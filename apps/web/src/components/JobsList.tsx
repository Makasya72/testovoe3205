import { useJobsStore } from '../store/jobs.store';
import { StatusBadge } from './StatusBadge';

export function JobsList() {
  const jobs = useJobsStore((state) => state.jobs);
  const activeJobId = useJobsStore((state) => state.activeJobId);
  const isLoadingJobs = useJobsStore((state) => state.isLoadingJobs);
  const setActiveJob = useJobsStore((state) => state.setActiveJob);

  return (
    <section className="list-section">
      <div className="section-title">
        <h2>Задания</h2>
        {isLoadingJobs && <span>Обновление...</span>}
      </div>

      {jobs.length === 0 ? (
        <p className="empty-state">Созданные задания появятся здесь.</p>
      ) : (
        <div className="job-list">
          {jobs.map((job) => (
            <button
              className={job.id === activeJobId ? 'job-row active' : 'job-row'}
              key={job.id}
              type="button"
              onClick={() => setActiveJob(job.id)}
            >
              <span className="job-id">{job.id.slice(0, 8)}</span>
              <span>{new Date(job.createdAt).toLocaleString()}</span>
              <StatusBadge status={job.status} />
              <span>
                {job.successCount} ok / {job.errorCount} err / {job.totalUrls} total
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
