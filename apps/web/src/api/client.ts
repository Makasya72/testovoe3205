export type JobStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'failed';

export type UrlStatus =
  | 'pending'
  | 'in_progress'
  | 'success'
  | 'error'
  | 'cancelled';

export interface UrlCheck {
  url: string;
  status: UrlStatus;
  httpStatus?: number;
  errorMessage?: string;
  startedAt?: string;
  completedAt?: string;
  durationMs?: number;
}

export interface JobSummary {
  id: string;
  createdAt: string;
  status: JobStatus;
  totalUrls: number;
  successCount: number;
  errorCount: number;
}

export interface JobDetails extends JobSummary {
  processedCount: number;
  urls: UrlCheck[];
}

interface CreateJobResponse {
  jobId: string;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    headers: {
      'Content-Type': 'application/json',
      ...init?.headers,
    },
    ...init,
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed with ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export const jobsApi = {
  createJob(urls: string[]) {
    return request<CreateJobResponse>('/api/jobs', {
      method: 'POST',
      body: JSON.stringify({ urls }),
    });
  },

  listJobs(signal?: AbortSignal) {
    return request<JobSummary[]>('/api/jobs', { signal });
  },

  getJob(id: string, signal?: AbortSignal) {
    return request<JobDetails>(`/api/jobs/${id}`, { signal });
  },

  cancelJob(id: string) {
    return request<JobDetails>(`/api/jobs/${id}`, {
      method: 'DELETE',
    });
  },
};
