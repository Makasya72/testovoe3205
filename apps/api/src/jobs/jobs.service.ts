import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { JobDetails, JobRecord, JobSummary, UrlCheck } from './job.types';

const MAX_CONCURRENT_HEAD_REQUESTS = 5;
const REQUEST_TIMEOUT_MS = 15_000;
const MAX_RESULT_DELAY_MS = 10_000;

@Injectable()
export class JobsService {
  private readonly jobs = new Map<string, JobRecord>();

  createJob(rawUrls: unknown): JobSummary {
    const urls = this.parseUrls(rawUrls);
    const now = new Date().toISOString();
    const job: JobRecord = {
      id: randomUUID(),
      createdAt: now,
      status: 'pending',
      totalUrls: urls.length,
      successCount: 0,
      errorCount: 0,
      processedCount: 0,
      cancelRequested: false,
      urls: urls.map((url) => ({
        url,
        status: 'pending',
      })),
    };

    this.jobs.set(job.id, job);
    void this.processJob(job).catch(() => {
      if (job.status !== 'cancelled') {
        job.status = 'failed';
      }
    });

    return this.toSummary(job);
  }

  listJobs(): JobSummary[] {
    return [...this.jobs.values()]
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
      .map((job) => this.toSummary(job));
  }

  getJob(id: string): JobDetails {
    const job = this.findJob(id);
    return this.toDetails(job);
  }

  cancelJob(id: string): JobDetails {
    const job = this.findJob(id);

    if (job.status !== 'completed' && job.status !== 'failed') {
      job.cancelRequested = true;
      job.status = 'cancelled';

      for (const item of job.urls) {
        if (item.status === 'pending') {
          item.status = 'cancelled';
          item.completedAt = new Date().toISOString();
        }
      }

      this.recalculateStats(job);
    }

    return this.toDetails(job);
  }

  private async processJob(job: JobRecord): Promise<void> {
    if (job.cancelRequested) {
      return;
    }

    job.status = 'in_progress';
    let nextIndex = 0;

    const getNextItem = (): UrlCheck | undefined => {
      while (nextIndex < job.urls.length) {
        const item = job.urls[nextIndex++];
        if (job.cancelRequested || job.status === 'cancelled') {
          if (item.status === 'pending') {
            item.status = 'cancelled';
            item.completedAt = new Date().toISOString();
          }
          return undefined;
        }

        if (item.status === 'pending') {
          return item;
        }
      }

      return undefined;
    };

    const worker = async () => {
      while (!job.cancelRequested) {
        const item = getNextItem();
        if (!item) {
          return;
        }

        await this.checkUrl(job, item);
      }
    };

    await Promise.all(
      Array.from(
        { length: Math.min(MAX_CONCURRENT_HEAD_REQUESTS, job.urls.length) },
        () => worker(),
      ),
    );

    if (!job.cancelRequested) {
      this.recalculateStats(job);
      job.status = 'completed';
    }
  }

  private async checkUrl(job: JobRecord, item: UrlCheck): Promise<void> {
    const startedAt = Date.now();
    item.status = 'in_progress';
    item.startedAt = new Date(startedAt).toISOString();

    try {
      const response = await this.head(item.url);
      await this.delay(Math.floor(Math.random() * (MAX_RESULT_DELAY_MS + 1)));

      item.httpStatus = response.status;
      if (response.ok) {
        item.status = 'success';
      } else {
        item.status = 'error';
        item.errorMessage = `HTTP ${response.status}`;
      }
    } catch (error) {
      await this.delay(Math.floor(Math.random() * (MAX_RESULT_DELAY_MS + 1)));

      item.status = 'error';
      item.errorMessage = error instanceof Error ? error.message : 'Request failed';
    } finally {
      const completedAt = Date.now();
      item.completedAt = new Date(completedAt).toISOString();
      item.durationMs = completedAt - startedAt;
      this.recalculateStats(job);
    }
  }

  private async head(url: string): Promise<Response> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      return await fetch(url, {
        method: 'HEAD',
        redirect: 'follow',
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }
  }

  private parseUrls(rawUrls: unknown): string[] {
    if (!Array.isArray(rawUrls)) {
      throw new BadRequestException('Field "urls" must be an array');
    }

    const urls = rawUrls
      .filter((value): value is string => typeof value === 'string')
      .map((value) => value.trim())
      .filter(Boolean);

    if (urls.length === 0) {
      throw new BadRequestException('At least one URL is required');
    }

    for (const url of urls) {
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          throw new Error('Unsupported protocol');
        }
      } catch {
        throw new BadRequestException(`Invalid URL: ${url}`);
      }
    }

    return urls;
  }

  private findJob(id: string): JobRecord {
    const job = this.jobs.get(id);
    if (!job) {
      throw new NotFoundException('Job not found');
    }

    return job;
  }

  private recalculateStats(job: JobRecord): void {
    job.successCount = job.urls.filter((item) => item.status === 'success').length;
    job.errorCount = job.urls.filter((item) => item.status === 'error').length;
    job.processedCount = job.urls.filter(
      (item) =>
        item.status === 'success' ||
        item.status === 'error' ||
        item.status === 'cancelled',
    ).length;
  }

  private toSummary(job: JobRecord): JobSummary {
    return {
      id: job.id,
      createdAt: job.createdAt,
      status: job.status,
      totalUrls: job.totalUrls,
      successCount: job.successCount,
      errorCount: job.errorCount,
    };
  }

  private toDetails(job: JobRecord): JobDetails {
    return {
      ...this.toSummary(job),
      processedCount: job.processedCount,
      urls: job.urls.map((item) => ({ ...item })),
    };
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
