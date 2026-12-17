import { useState } from 'react';
import { motion } from 'framer-motion';

const CATEGORY_COLORS = [
  '#4F46E5',
  '#7C3AED',
  '#6366F1',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#EC4899',
];

export function MonthlyTrendChart({ data = [] }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (!data.length) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-slate-400">
        No monthly complaint trend data available yet.
      </div>
    );
  }

  const maxValue = Math.max(4, ...data.map((d) => Math.max(d.submitted, d.resolved)));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500" />
            Submitted
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-violet-400 dark:bg-violet-500" />
            Resolved
          </span>
        </div>
        {hoveredIdx !== null && data[hoveredIdx] && (
          <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
            {data[hoveredIdx].month}: {data[hoveredIdx].submitted} submitted ·{' '}
            {data[hoveredIdx].resolved} resolved
          </span>
        )}
      </div>

      <div className="relative h-56 flex items-end justify-between gap-3 pt-4 pb-2 border-b border-slate-100 dark:border-slate-800">
        {/* Horizontal guide lines */}
        <div className="pointer-events-none absolute inset-x-0 top-4 bottom-2 flex flex-col justify-between">
          {[0, 1, 2, 3].map((line) => (
            <div
              key={line}
              className="w-full border-t border-dashed border-slate-200/70 dark:border-slate-800/80"
            />
          ))}
        </div>

        {data.map((item, idx) => {
          const submittedPct = Math.max(4, (item.submitted / maxValue) * 100);
          const resolvedPct = Math.max(4, (item.resolved / maxValue) * 100);
          const isHovered = hoveredIdx === idx;

          return (
            <div
              key={item.month}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className={`relative z-10 flex-1 h-full flex flex-col items-center justify-end gap-1.5 rounded-lg px-1 py-1 transition-colors cursor-pointer ${
                isHovered ? 'bg-indigo-50/60 dark:bg-indigo-500/10' : ''
              }`}
            >
              <div className="w-full flex-1 flex items-end justify-center gap-1.5 px-1">
                <div className="relative w-full max-w-[20px] h-full flex items-end">
                  <motion.div
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{
                      duration: 0.48,
                      delay: idx * 0.06,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{ height: `${submittedPct}%`, transformOrigin: 'bottom' }}
                    className="w-full rounded-t-md bg-gradient-to-t from-indigo-600 to-indigo-400"
                    title={`${item.month} Submitted: ${item.submitted}`}
                  />
                </div>
                <div className="relative w-full max-w-[20px] h-full flex items-end">
                  <motion.div
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{
                      duration: 0.48,
                      delay: idx * 0.06 + 0.08,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{ height: `${resolvedPct}%`, transformOrigin: 'bottom' }}
                    className="w-full rounded-t-md bg-gradient-to-t from-violet-500 to-violet-300 dark:from-violet-600 dark:to-violet-400"
                    title={`${item.month} Resolved: ${item.resolved}`}
                  />
                </div>
              </div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {item.month}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CategoryBreakdownChart({ data = [] }) {
  const [activeCategory, setActiveCategory] = useState(null);

  if (!data.length) {
    return (
      <div className="h-56 flex items-center justify-center text-sm text-slate-400">
        No category data available yet.
      </div>
    );
  }

  const total = data.reduce((sum, item) => sum + item.count, 0) || 1;
  const maxCount = Math.max(...data.map((d) => d.count), 1);

  return (
    <div className="space-y-3.5">
      {data.map((item, idx) => {
        const pct = Math.round((item.count / total) * 100);
        const widthPct = Math.max(8, (item.count / maxCount) * 100);
        const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
        const isActive = activeCategory === item.category;

        return (
          <div
            key={item.category}
            onMouseEnter={() => setActiveCategory(item.category)}
            onMouseLeave={() => setActiveCategory(null)}
            className={`rounded-lg p-1.5 -mx-1.5 transition-colors ${
              isActive ? 'bg-slate-50 dark:bg-slate-800/60' : ''
            }`}
          >
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                {item.category}
              </span>
              <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0 ml-2">
                {item.count} ({pct}%)
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.5, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: color,
                  transformOrigin: 'left',
                }}
                className="h-full rounded-full"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
