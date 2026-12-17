import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiFilter, FiImage, FiPlus, FiRefreshCw, FiSearch } from 'react-icons/fi';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { ALL_STATUSES, StatusBadge } from '../components/StatusBadge.jsx';
import { ALL_PRIORITIES, PriorityIndicator } from '../components/PriorityIndicator.jsx';
import { TableSkeleton } from '../components/SkeletonLoader.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

function formatDate(val) {
  if (!val) return '—';
  return new Date(val).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ComplaintsPage({
  initialStatus = 'All',
  globalSearch = '',
  refreshSignal,
  onOpenSubmitModal,
  onSelectComplaint,
}) {
  const { user } = useAuth();
  const toast = useToast();

  const [complaints, setComplaints] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(globalSearch);
  const [statusFilter, setStatusFilter] = useState(initialStatus || 'All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');

  const debouncedSearch = useDebounce(search, 250);

  useEffect(() => {
    setSearch(globalSearch);
  }, [globalSearch]);

  useEffect(() => {
    if (initialStatus) setStatusFilter(initialStatus);
  }, [initialStatus]);

  useEffect(() => {
    api.departments
      .list()
      .then((res) => {
        setCategories((res.departments || []).map((d) => d.categoryName));
      })
      .catch(() => {});
  }, []);

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.complaints.list({
        search: debouncedSearch,
        status: statusFilter,
        category: categoryFilter,
        priority: priorityFilter,
        sort: sortBy,
      });
      setComplaints(res.complaints || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load complaints.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, categoryFilter, priorityFilter, sortBy, toast]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints, refreshSignal]);

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setCategoryFilter('All');
    setPriorityFilter('All');
    setSortBy('newest');
  };

  const hasFilters =
    Boolean(search) ||
    statusFilter !== 'All' ||
    categoryFilter !== 'All' ||
    priorityFilter !== 'All';

  const pageTitle =
    user?.role === 'admin'
      ? 'All Campus Complaints'
      : user?.role === 'staff'
      ? 'Assigned Tasks & Resolutions'
      : 'My Submitted Complaints';

  const pageSubtitle =
    user?.role === 'admin'
      ? 'Review, assign to department staff, prioritize, and track every campus complaint.'
      : user?.role === 'staff'
      ? 'Click any task to update status, add work notes, and upload proof of resolution.'
      : 'Track status transitions, review resolution proofs, and inspect your complaint history.';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {pageTitle}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{pageSubtitle}</p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={fetchComplaints}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <FiRefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {(user?.role === 'student' || user?.role === 'admin') && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onOpenSubmitModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FiPlus className="w-4 h-4" />
              New Complaint
            </motion.button>
          )}
        </div>
      </div>

      {/* Status Segmented Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {['All', ...ALL_STATUSES].map((st) => {
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {st}
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-4 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <FiSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, ticket ID, description, or location..."
            className="w-full pl-10 pr-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          >
            <option value="All">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          >
            <option value="All">All Priorities</option>
            {ALL_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort complaints"
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          >
            <option value="newest">Newest First</option>
            <option value="updated">Recently Updated</option>
            <option value="oldest">Oldest First</option>
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-3 py-2 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Complaints Table */}
      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <FiFilter className="w-3.5 h-3.5" />
            Showing <strong className="font-mono text-slate-900 dark:text-white tabular-nums">{complaints.length}</strong>{' '}
            {complaints.length === 1 ? 'complaint' : 'complaints'}
          </span>
          <span>Click any row to open full details</span>
        </div>

        {loading ? (
          <TableSkeleton rows={6} />
        ) : complaints.length === 0 ? (
          <EmptyState
            title={hasFilters ? 'No complaints match your filters' : 'No complaints found'}
            description={
              hasFilters
                ? 'Try clearing your search or selecting another status category.'
                : user?.role === 'staff'
                ? 'When campus administrators assign complaints to you, they will appear here.'
                : 'Submit your first campus complaint to track it from submission to resolution.'
            }
            actionLabel={
              hasFilters
                ? 'Clear Filters'
                : user?.role === 'student'
                ? 'Submit New Complaint'
                : undefined
            }
            onAction={
              hasFilters
                ? resetFilters
                : user?.role === 'student'
                ? onOpenSubmitModal
                : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-5 pr-3">Ticket & Summary</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Priority</th>
                  {user?.role !== 'student' && <th className="py-3 px-3 hidden lg:table-cell">Reporter</th>}
                  {user?.role !== 'staff' && <th className="py-3 px-3 hidden xl:table-cell">Assigned Staff</th>}
                  <th className="py-3 pl-3 pr-5 text-right">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {complaints.map((item, idx) => (
                  <motion.tr
                    key={item._id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, delay: Math.min(idx * 0.025, 0.25) }}
                    onClick={() => onSelectComplaint(item._id)}
                    className="hover:bg-slate-50/90 dark:hover:bg-slate-800/45 transition-colors cursor-pointer"
                  >
                    <td className="py-3.5 pl-5 pr-3 max-w-sm">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-900 dark:text-white truncate">
                          {item.title}
                        </span>
                        {item.images?.length > 0 && (
                          <FiImage
                            title={`${item.images.length} photo(s)`}
                            className="w-3.5 h-3.5 text-indigo-500 shrink-0"
                          />
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono tabular-nums">{item.ticketNumber}</span>
                        <span>·</span>
                        <span className="truncate">{item.location}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {item.category}
                    </td>
                    <td className="py-3.5 px-3">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="py-3.5 px-3">
                      <PriorityIndicator priority={item.priority} />
                    </td>
                    {user?.role !== 'student' && (
                      <td className="py-3.5 px-3 hidden lg:table-cell text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {item.student?.name || '—'}
                      </td>
                    )}
                    {user?.role !== 'staff' && (
                      <td className="py-3.5 px-3 hidden xl:table-cell text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {item.assignedTo?.name || (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                      </td>
                    )}
                    <td className="py-3.5 pl-3 pr-5 text-right text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {formatDate(item.createdAt)}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
