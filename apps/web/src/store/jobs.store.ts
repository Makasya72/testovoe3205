import { create } from 'zustand';
import { JobDetails, JobSummary, jobsApi } from '../api/client';

interface JobsState {
  jobs: JobSummary[];
  activeJobId?: string;
  activeJob?: JobDetails;
  isLoadingJobs: boolean;
  isLoadingDetails: boolean;
  isSubmitting: boolean;
  error?: string;
  fetchJobs: (signal?: AbortSignal) => Promise<void>;
  fetchJob: (jobId: string, signal?: AbortSignal) => Promise<JobDetails | undefined>;
  createJob: (urls: string[]) => Promise<void>;
  cancelActiveJob: () => Promise<void>;
  setActiveJob: (jobId: string) => void;
  clearError: () => void;
}

function isAbort(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError';
}

export const useJobsStore = create<JobsState>((set, get) => ({
  jobs: [],
  isLoadingJobs: false,
  isLoadingDetails: false,
  isSubmitting: false,

  async fetchJobs(signal) {
    set({ isLoadingJobs: true });
    try {
      const jobs = await jobsApi.listJobs(signal);
      set({ jobs, error: undefined });
    } catch (error) {
      if (!isAbort(error)) {
        set({ error: error instanceof Error ? error.message : 'Failed to load jobs' });
      }
    } finally {
      set({ isLoadingJobs: false });
    }
  },

  async fetchJob(jobId, signal) {
    set({ isLoadingDetails: true });
    try {
      const details = await jobsApi.getJob(jobId, signal);
      if (get().activeJobId === jobId) {
        set({ activeJob: details, error: undefined });
      }
      return details;
    } catch (error) {
      if (!isAbort(error) && get().activeJobId === jobId) {
        set({ error: error instanceof Error ? error.message : 'Failed to load job' });
      }
      return undefined;
    } finally {
      if (get().activeJobId === jobId) {
        set({ isLoadingDetails: false });
      }
    }
  },

  async createJob(urls) {
    set({ isSubmitting: true, error: undefined });
    try {
      const { jobId } = await jobsApi.createJob(urls);
      set({ activeJobId: jobId, activeJob: undefined });
      await get().fetchJobs();
      await get().fetchJob(jobId);
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to create job' });
    } finally {
      set({ isSubmitting: false });
    }
  },

  async cancelActiveJob() {
    const jobId = get().activeJobId;
    if (!jobId) {
      return;
    }

    try {
      const details = await jobsApi.cancelJob(jobId);
      if (get().activeJobId === jobId) {
        set({ activeJob: details, error: undefined });
      }
      await get().fetchJobs();
    } catch (error) {
      set({ error: error instanceof Error ? error.message : 'Failed to cancel job' });
    }
  },

  setActiveJob(jobId) {
    set({ activeJobId: jobId, activeJob: undefined, error: undefined });
  },

  clearError() {
    set({ error: undefined });
  },
}));
