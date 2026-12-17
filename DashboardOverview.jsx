import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FiActivity,
  FiArrowRight,
  FiCheckCircle,
  FiClock,
  FiFileText,
  FiLoader,
  FiPlus,
  FiUsers,
} from 'react-icons/fi';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { StatCard } from '../components/StatCard.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { PriorityIndicator } from '../components/PriorityIndicator.jsx';
import { CategoryBreakdownChart, MonthlyTrendChart } from '../components/Charts.jsx';
import { ChartSkeleton, StatCardSkeleton, TableSkeleton } from '../components/SkeletonLoader.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

function formatShortDate(val) {
  if (!val) return '—';
  return new Date(val).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatTimeAgo(val) {
  const diff = Date.now() - new Date(val).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function DashboardOverview({
  refreshSignal,
  onNavigate,
  onOpenSubmitModal,
  onSelectComplaint,
}) {
  const { user } = useAuth();
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.analytics.overview();
      setData(res);
    } catch (err) {
      toast.error(err.message || 'Could not load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview, refreshSignal]);

  const stats = data?.stats || {
    totalComplaints: 0,
    pendingComplaints: 0,
    inProgressComplaints: 0,
    resolvedComplaints: 0,
    resolutionRate: 0,
    avgResolutionHours: 0,
    totalStudents: 0,
    totalStaff: 0,
  };

  const roleHeading =
    user?.role === 'admin'
      ? 'Campus Operations Overview'
      : user?.role === 'staff'
      ? 'Assigned Maintenance Workspace'
      : `Welcome back, ${user?.name?.split(' ')[0] || 'Student'}`;

  const roleSubheading =
    user?.role === 'admin'
      ? 'Monitor campus-wide complaint volume, dispatch teams, and track SLA resolution performance.'
      : user?.role === 'staff'
      ? `Review assigned tasks for ${user?.departmentName || 'your department'} and upload proof of resolution.`
      : 'Track your submitted campus complaints in real time and stay updated on every resolution step.';

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {roleHeading}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
            {roleSubheading}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {user?.role === 'student' && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onOpenSubmitModal}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-sm font-medium px-4 py-2.5 shadow-sm shadow-indigo-600/20 cursor-pointer whitespace-nowrap"
            >
              <FiPlus className="w-4 h-4" />
              Submit Complaint
            </motion.button>
          )}
          {user?.role === 'admin' && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-sm font-medium px-4 py-2.5 cursor-pointer whitespace-nowrap"
            >
              Generate Report
              <FiArrowRight className="w-4 h-4" />
            </motion.button>
          )}
          {user?.role === 'staff' && (
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onNavigate('complaints')}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2.5 cursor-pointer whitespace-nowrap"
            >
              Open Task Queue
              <FiArrowRight className="w-4 h-4" />
            </motion.button>
          )}
        </div>
      </div>

      {/* KPI Stat Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {loading ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <StatCard
              index={0}
              label={user?.role === 'staff' ? 'Assigned Tasks' : 'Total Complaints'}
              value={stats.totalComplaints}
              helper={
                user?.role === 'admin'
                  ? `${stats.totalStudents} students · ${stats.totalStaff} staff active`
                  : `${stats.resolutionRate}% overall resolution rate`
              }
              icon={FiFileText}
              accent="indigo"
              onClick={() => onNavigate('complaints')}
            />
            <StatCard
              index={1}
              label="Pending Complaints"
              value={stats.pendingComplaints}
              helper="Submitted, under review, or assigned"
              icon={FiClock}
              accent="amber"
              onClick={() => onNavigate('complaints', { status: 'Submitted' })}
            />
            <StatCard
              index={2}
              label="In-Progress"
              value={stats.inProgressComplaints}
              helper="Active campus maintenance work"
              icon={FiLoader}
              accent="violet"
              onClick={() => onNavigate('complaints', { status: 'In Progress' })}
            />
            <StatCard
              index={3}
              label="Resolved Complaints"
              value={stats.resolvedComplaints}
              helper={
                stats.avgResolutionHours > 0
                  ? `Avg turnaround ${stats.avgResolutionHours}h`
                  : 'Verified resolutions completed'
              }
              icon={FiCheckCircle}
              accent="emerald"
              onClick={() => onNavigate('complaints', { status: 'Resolved' })}
            />
          </>
        )}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.12 }}
          className="lg:col-span-7 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Complaint Volume & Resolution Trend
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Six-month comparison of submitted versus resolved tickets
              </p>
            </div>
            <span className="font-mono text-xs text-indigo-600 dark:text-indigo-400 tabular-nums shrink-0">
              {stats.resolutionRate}% resolved
            </span>
          </div>
          {loading ? <ChartSkeleton /> : <MonthlyTrendChart data={data?.monthlyTrend || []} />}
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.16 }}
          className="lg:col-span-5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 sm:p-6"
        >
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Complaints by Category
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Distribution across campus service departments
              </p>
            </div>
            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={() => onNavigate('departments')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                Manage
              </button>
            )}
          </div>
          {loading ? (
            <ChartSkeleton />
          ) : (
            <CategoryBreakdownChart data={data?.categoryBreakdown || []} />
          )}
        </motion.section>
      </div>

      {/* Bottom Split: Recent Complaints Table + Activity Timeline */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-8 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {user?.role === 'staff' ? 'Recent Assigned Tasks' : 'Recent Complaints'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Click any complaint row to inspect evidence, timeline, or take action
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('complaints')}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer whitespace-nowrap"
            >
              View all
              <FiArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {loading ? (
            <TableSkeleton rows={5} />
          ) : !data?.recentComplaints?.length ? (
            <EmptyState
              title="No complaints recorded yet"
              description={
                user?.role === 'student'
                  ? 'Submit your first campus maintenance or facility request to start tracking.'
                  : 'No complaints match your workspace scope yet.'
              }
              actionLabel={user?.role === 'student' ? 'Submit Complaint' : undefined}
              onAction={user?.role === 'student' ? onOpenSubmitModal : undefined}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-3 pl-5 pr-3">Ticket & Issue</th>
                    <th className="py-3 px-3 hidden sm:table-cell">Category</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 hidden md:table-cell">Priority</th>
                    <th className="py-3 pl-3 pr-5 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                  {data.recentComplaints.map((item, idx) => (
                    <motion.tr
                      key={item._id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2, delay: idx * 0.03 }}
                      onClick={() => onSelectComplaint(item._id)}
                      className="hover:bg-slate-50/90 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 pl-5 pr-3 max-w-xs">
                        <div className="font-medium text-slate-900 dark:text-white truncate">
                          {item.title}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono tabular-nums">{item.ticketNumber}</span>
                          <span>·</span>
                          <span className="truncate">{item.location}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 hidden sm:table-cell text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {item.category}
                      </td>
                      <td className="py-3.5 px-3">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="py-3.5 px-3 hidden md:table-cell">
                        <PriorityIndicator priority={item.priority} />
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {formatShortDate(item.createdAt)}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Recent Activity Timeline */}
        <section className="xl:col-span-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5">
          <div className="flex items-center justify-between gap-2 mb-5">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <FiActivity className="w-4 h-4 text-indigo-500" />
              Recent Activity
            </h2>
            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={() => onNavigate('users')}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
              >
                <FiUsers className="w-3.5 h-3.5" />
                Teams
              </button>
            )}
          </div>

          {loading ? (
            <div className="space-y-4 animate-pulse">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-1.5">
                  <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                  <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
                </div>
              ))}
            </div>
          ) : !data?.recentActivity?.length ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-8 text-center">
              Status updates and resolution milestones will appear here.
            </p>
          ) : (
            <ol className="space-y-4">
              {data.recentActivity.map((event) => (
                <li
                  key={event.id}
                  onClick={() => onSelectComplaint(event.complaintId)}
                  className="group flex items-start gap-3 cursor-pointer"
                >
                  <div className="mt-1.5 w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-medium text-indigo-600 dark:text-indigo-400 group-hover:underline">
                        {event.ticketNumber}
                      </span>
                      <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                        {formatTimeAgo(event.timestamp)}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200 mt-0.5 truncate">
                      {event.actorName} · {event.status}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                      {event.note || event.complaintTitle}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
