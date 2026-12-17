import { motion } from 'framer-motion';
import { useAnimatedCounter } from '../hooks/useAnimatedCounter.js';

export function StatCard({
  label,
  value,
  suffix = '',
  helper,
  icon: Icon,
  accent = 'indigo',
  index = 0,
  onClick,
}) {
  const animated = useAnimatedCounter(value, 650);

  const accentClasses = {
    indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400',
    violet: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
      whileHover={onClick ? { y: -2 } : undefined}
      onClick={onClick}
      className={`rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 transition-colors ${
        onClick
          ? 'cursor-pointer hover:border-indigo-300 dark:hover:border-indigo-500/40'
          : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">{label}</p>
        {Icon && (
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              accentClasses[accent] || accentClasses.indigo
            }`}
          >
            <Icon className="w-4.5 h-4.5" />
          </div>
        )}
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
          {animated.toLocaleString()}
          {suffix}
        </span>
      </div>
      {helper && (
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">{helper}</p>
      )}
    </motion.div>
  );
}
