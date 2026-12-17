import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiDownload, FiPrinter } from 'react-icons/fi';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { ALL_STATUSES, StatusBadge } from '../components/StatusBadge.jsx';
import { TableSkeleton } from '../components/SkeletonLoader.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function ReportsPage({ onSelectComplaint }) {
  const toast = useToast();
  const [report, setReport] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [filters, setFilters] = useState({
    category: 'All',
    status: 'All',
    dateFrom: '',
    dateTo: '',
  });

  useEffect(() => {
    api.departments
      .list()
      .then((res) => setCategories((res.departments || []).map((d) => d.categoryName)))
      .catch(() => {});
  }, []);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.analytics.reports(filters);
      setReport(res);
    } catch (err) {
      toast.error(err.message || 'Could not generate report.');
    } finally {
      setLoading(false);
    }
  }, [filters, toast]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleDownloadCsv = () => {
    const rows = report?.complaints || [];
    if (!rows.length) {
      toast.info('No complaints in the current report to export.');
      return;
    }

    const headers = [
      'Ticket Number',
      'Title',
      'Category',
      'Location',
      'Priority',
      'Status',
      'Student',
      'Assigned Staff',
      'Submitted Date',
      'Resolution Notes',
    ];

    const lines = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((c) =>
        [
          c.ticketNumber,
          c.title,
          c.category,
          c.location,
          c.priority,
          c.status,
          c.student?.name || '',
          c.assignedTo?.name || 'Unassigned',
          new Date(c.createdAt).toISOString().slice(0, 10),
          c.resolutionNotes || '',
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `campuscare-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${rows.length} complaints to CSV.`);
  };

  const summary = report?.summary || {
    total: 0,
    resolved: 0,
    inProgress: 0,
    pending: 0,
    rejected: 0,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Analytics & Operations Reports
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Filter campus complaint metrics by date, category, or status and export CSV reports.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <FiPrinter className="w-4 h-4" />
            Print
          </button>
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 cursor-pointer whitespace-nowrap"
          >
            <FiDownload className="w-4 h-4" />
            Download CSV
          </motion.button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            Category
          </label>
          <select
            value={filters.category}
            onChange={(e) => setFilters((p) => ({ ...p, category: e.target.value }))}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          >
            <option value="All">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            Status
          </label>
          <select
            value={filters.status}
            onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          >
            <option value="All">All Statuses</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            From Date
          </label>
          <input
            type="date"
            value={filters.dateFrom}
            onChange={(e) => setFilters((p) => ({ ...p, dateFrom: e.target.value }))}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
            To Date
          </label>
          <input
            type="date"
            value={filters.dateTo}
            onChange={(e) => setFilters((p) => ({ ...p, dateTo: e.target.value }))}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        {[
          { label: 'Matched Total', value: summary.total },
          { label: 'Resolved', value: summary.resolved },
          { label: 'In Progress', value: summary.inProgress },
          { label: 'Pending / Assigned', value: summary.pending },
          { label: 'Rejected', value: summary.rejected },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{metric.label}</p>
            <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {metric.value}
            </p>
          </div>
        ))}
      </div>

      {/* Category Performance Breakdown */}
      {report?.categorySummary?.length > 0 && (
        <section className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Department Resolution Summary
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-5 pr-3">Category</th>
                  <th className="py-3 px-3 text-right">Total</th>
                  <th className="py-3 px-3 text-right">Resolved</th>
                  <th className="py-3 px-3 text-right">Open</th>
                  <th className="py-3 pl-3 pr-5 text-right">Completion Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {report.categorySummary.map((row) => {
                  const rate = row.total ? Math.round((row.resolved / row.total) * 100) : 0;
                  return (
                    <tr key={row.category}>
                      <td className="py-3 pl-5 pr-3 font-medium text-slate-900 dark:text-white">
                        {row.category}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{row.total}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                        {row.resolved}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-600 dark:text-amber-400">
                        {row.pending}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right">
                        <div className="inline-flex items-center gap-2.5">
                          <div className="w-24 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              style={{ width: `${rate}%` }}
                              className="h-full rounded-full bg-indigo-600"
                            />
                          </div>
                          <span className="font-mono text-xs tabular-nums w-9 text-right">
                            {rate}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Filtered Ledger */}
      <section className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Report Records
          </h2>
        </div>
        {loading ? (
          <TableSkeleton rows={5} />
        ) : !report?.complaints?.length ? (
          <EmptyState
            title="No complaints match these report criteria"
            description="Adjust the category, status, or date range filters above."
            actionLabel="Reset Filters"
            onAction={() =>
              setFilters({ category: 'All', status: 'All', dateFrom: '', dateTo: '' })
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-5 pr-3">Ticket</th>
                  <th className="py-3 px-3">Title</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Assigned</th>
                  <th className="py-3 pl-3 pr-5 text-right">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {report.complaints.map((c) => (
                  <tr
                    key={c._id}
                    onClick={() => onSelectComplaint(c._id)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                  >
                    <td className="py-3 pl-5 pr-3 font-mono text-xs tabular-nums text-indigo-600 dark:text-indigo-400">
                      {c.ticketNumber}
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-900 dark:text-white max-w-xs truncate">
                      {c.title}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">
                      {c.category}
                    </td>
                    <td className="py-3 px-3">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300">
                      {c.assignedTo?.name || 'Unassigned'}
                    </td>
                    <td className="py-3 pl-3 pr-5 text-right text-xs font-mono tabular-nums text-slate-500">
                      {new Date(c.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
