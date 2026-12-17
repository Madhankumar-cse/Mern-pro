import { FiAlertOctagon, FiAlertTriangle, FiArrowDown, FiMinus } from 'react-icons/fi';

const PRIORITY_STYLES = {
  Critical: {
    icon: FiAlertOctagon,
    color: 'text-rose-600 dark:text-rose-400',
  },
  High: {
    icon: FiAlertTriangle,
    color: 'text-amber-600 dark:text-amber-400',
  },
  Medium: {
    icon: FiMinus,
    color: 'text-indigo-600 dark:text-indigo-400',
  },
  Low: {
    icon: FiArrowDown,
    color: 'text-slate-500 dark:text-slate-400',
  },
};

export const ALL_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export function PriorityIndicator({ priority = 'Medium' }) {
  const style = PRIORITY_STYLES[priority] || PRIORITY_STYLES.Medium;
  const Icon = style.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${style.color}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{priority}</span>
    </span>
  );
}
