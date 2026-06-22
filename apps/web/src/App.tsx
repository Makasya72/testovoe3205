import { useEffect } from 'react';
import { JobStatus } from './api/client';
import { CreateJobForm } from './components/CreateJobForm';
import { JobDetails } from './components/JobDetails';
import { JobsList } from './components/JobsList';
import { useJobsStore } from './store/jobs.store';

const finalStatuses: JobStatus[] = ['completed', 'cancelled', 'failed'];

export function App() {
  const activeJobId = useJobsStore((state) => state.activeJobId);
  const error = useJobsStore((state) => state.error);
  const clearError = useJobsStore((state) => state.clearError);
  const fetchJobs = useJobsStore((state) => state.fetchJobs);
  const fetchJob = useJobsStore((state) => state.fetchJob);

  useEffect(() => {
    const controller = new AbortController();
    void fetchJobs(controller.signal);
    return () => controller.abort();
  }, [fetchJobs]);

  useEffect(() => {
    if (!activeJobId) {
      return undefined;
    }

    let stopped = false;
    let timeoutId: number | undefined;
    let controller: AbortController | undefined;

    const poll = async () => {
      controller = new AbortController();
      const details = await fetchJob(activeJobId, controller.signal);
      await fetchJobs(controller.signal);

      if (!stopped && details && !finalStatuses.includes(details.status)) {
        timeoutId = window.setTimeout(poll, 1500);
      }
    };

    void poll();

    return () => {
      stopped = true;
      controller?.abort();
      if (timeoutId) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [activeJobId, fetchJob, fetchJobs]);

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <h1>Проверка URL</h1>
          <p>Асинхронные задания с фоновыми HEAD-запросами.</p>
        </div>
      </header>

      {error && (
        <div className="error-bar">
          <span>{error}</span>
          <button type="button" onClick={clearError}>
            Закрыть
          </button>
        </div>
      )}

      <div className="layout">
        <aside>
          <CreateJobForm />
          <JobsList />
        </aside>
        <JobDetails />
      </div>
    </main>
  );
}
