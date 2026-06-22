import { FormEvent, useState } from 'react';
import { useJobsStore } from '../store/jobs.store';

export function CreateJobForm() {
  const [value, setValue] = useState('');
  const createJob = useJobsStore((state) => state.createJob);
  const isSubmitting = useJobsStore((state) => state.isSubmitting);

  const urls = value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (urls.length === 0) {
      return;
    }

    await createJob(urls);
    setValue('');
  }

  return (
    <form className="toolbar-section" onSubmit={handleSubmit}>
      <label htmlFor="urls">URL для проверки</label>
      <textarea
        id="urls"
        rows={7}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={'https://example.com\nhttps://github.com'}
      />
      <div className="form-actions">
        <span>{urls.length} URL</span>
        <button type="submit" disabled={isSubmitting || urls.length === 0}>
          {isSubmitting ? 'Запуск...' : 'Запустить проверку'}
        </button>
      </div>
    </form>
  );
}
