export function StatCardSkeleton() {
  return (
    <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="h-4 w-28 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-9 w-9 rounded-lg bg-slate-200 dark:bg-slate-800" />
      </div>
      <div className="mt-4 h-8 w-16 rounded bg-slate-200 dark:bg-slate-800" />
      <div className="mt-2.5 h-3 w-36 rounded bg-slate-100 dark:bg-slate-800/70" />
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-800/80 animate-pulse">
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="flex items-center justify-between gap-4 px-5 py-3.5">
          <div className="flex-1 space-y-2">
            <div className="h-4 w-2/5 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-3 w-1/3 rounded bg-slate-100 dark:bg-slate-800/70" />
          </div>
          <div className="h-6 w-24 rounded-md bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-20 rounded bg-slate-100 dark:bg-slate-800/70 hidden sm:block" />
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="h-60 rounded-lg bg-slate-100/70 dark:bg-slate-800/40 animate-pulse flex items-end justify-around p-6 gap-4">
      {[42, 68, 52, 84, 61, 74].map((h, i) => (
        <div
          key={i}
          style={{ height: `${h}%` }}
          className="flex-1 rounded-t-md bg-slate-200 dark:bg-slate-800"
        />
      ))}
    </div>
  );
}
