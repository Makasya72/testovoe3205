import { JobStatus } from '../api/client';
import { useJobsStore } from '../store/jobs.store';
import { StatusBadge } from './StatusBadge';

const finalStatuses: JobStatus[] = ['completed', 'cancelled', 'failed'];

export function JobDetails() {
  const activeJob = useJobsStore((state) => state.activeJob);
  const activeJobId = useJobsStore((state) => state.activeJobId);
  const isLoadingDetails = useJobsStore((state) => state.isLoadingDetails);
  const cancelActiveJob = useJobsStore((state) => state.cancelActiveJob);

  if (!activeJobId) {
    return (
      <section className="details-section">
        <p className="empty-state">Выберите или создайте задание.</p>
      </section>
    );
  }

  if (!activeJob) {
    return (
      <section className="details-section">
        <p className="empty-state">
          {isLoadingDetails ? 'Загрузка задания...' : 'Нет данных по заданию.'}
        </p>
      </section>
    );
  }

  const canCancel = !finalStatuses.includes(activeJob.status);
  const progressText = `${activeJob.processedCount} из ${activeJob.totalUrls} обработано`;

  return (
    <section className="details-section">
      <div className="details-header">
        <div>
          <h2>Активное задание</h2>
          <p className="muted">{activeJob.id}</p>
        </div>
        <div className="details-actions">
          <StatusBadge status={activeJob.status} />
          <button type="button" disabled={!canCancel} onClick={cancelActiveJob}>
            Отменить задание
          </button>
        </div>
      </div>

      <div className="progress-block">
        <div className="progress-meta">
          <span>{progressText}</span>
          <span>
            {activeJob.successCount} успешно, {activeJob.errorCount} с ошибкой
          </span>
        </div>
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${activeJob.totalUrls ? (activeJob.processedCount / activeJob.totalUrls) * 100 : 0}%`,
            }}
          />
        </div>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>URL</th>
              <th>Статус</th>
              <th>HTTP</th>
              <th>Ошибка</th>
              <th>Длительность</th>
            </tr>
          </thead>
          <tbody>
            {activeJob.urls.map((item) => (
              <tr key={item.url}>
                <td className="url-cell">{item.url}</td>
                <td>
                  <StatusBadge status={item.status} />
                </td>
                <td>{item.httpStatus ?? '-'}</td>
                <td>{item.errorMessage ?? '-'}</td>
                <td>{item.durationMs ? `${item.durationMs} мс` : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
