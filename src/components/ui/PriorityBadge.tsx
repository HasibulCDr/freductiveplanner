import { Priority } from '../../types';

export function PriorityBadge({ priority }: { priority: Priority }) {
  if (priority === 'High') {
    return (
      <span className="px-2.5 py-0.5 rounded-full bg-error-container text-on-error-container font-label text-label-sm shrink-0">
        High
      </span>
    );
  }
  if (priority === 'Medium') {
    return (
      <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm shrink-0">
        Medium
      </span>
    );
  }
  return (
    <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-on-surface-variant font-label text-label-sm shrink-0">
      Low
    </span>
  );
}
