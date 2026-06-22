import { JobStatus, UrlStatus } from '../api/client';

interface StatusBadgeProps {
  status: JobStatus | UrlStatus;
}

const labels: Record<JobStatus | UrlStatus, string> = {
  pending: 'pending',
  in_progress: 'in progress',
  completed: 'completed',
  cancelled: 'cancelled',
  failed: 'failed',
  success: 'success',
  error: 'error',
};

export function StatusBadge({ status }: StatusBadgeProps) {
  return <span className={`status status-${status}`}>{labels[status]}</span>;
}
