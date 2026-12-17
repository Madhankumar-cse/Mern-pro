import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiBell, FiCheck, FiCheckCircle, FiExternalLink } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

function formatTimestamp(val) {
  return new Date(val).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function NotificationsPage({ onSelectComplaint }) {
  const {
    notifications,
    unreadCount,
    refreshNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAuth();

  const [filter, setFilter] = useState('all'); // 'all' | 'unread'

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  const visible =
    filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Notifications Center
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Stay informed on complaint assignments, status updates, and resolution proofs.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                filter === 'all'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('unread')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                filter === 'unread'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <FiCheck className="w-3.5 h-3.5" />
              Mark all read
            </button>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 overflow-hidden">
        {visible.length === 0 ? (
          <EmptyState
            icon={FiBell}
            title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            description="When complaints are submitted, assigned, or resolved, real-time updates appear here."
          />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {visible.map((item, idx) => (
              <motion.li
                key={item._id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, delay: Math.min(idx * 0.03, 0.2) }}
                className={`px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  !item.isRead ? 'bg-indigo-50/40 dark:bg-indigo-500/5' : ''
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </span>
                    {!item.isRead && (
                      <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                        · Unread
                      </span>
                    )}
                    <span className="text-xs text-slate-400 tabular-nums">
                      · {formatTimestamp(item.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{item.message}</p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {item.complaint?._id && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!item.isRead) markNotificationRead(item._id);
                        onSelectComplaint(item.complaint._id);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                    >
                      Open {item.complaint.ticketNumber || 'Ticket'}
                      <FiExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {!item.isRead && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(item._id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer whitespace-nowrap"
                    >
                      <FiCheckCircle className="w-3.5 h-3.5" />
                      Mark read
                    </button>
                  )}
                </div>
              </motion.li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
