import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiMapPin,
  FiTrash2,
  FiUploadCloud,
  FiUser,
  FiUserCheck,
} from 'react-icons/fi';
import { Modal } from './Modal.jsx';
import { ALL_STATUSES, StatusBadge } from './StatusBadge.jsx';
import { ALL_PRIORITIES, PriorityIndicator } from './PriorityIndicator.jsx';
import { SafeImage } from './SafeImage.jsx';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

function formatDateTime(val) {
  if (!val) return '—';
  return new Date(val).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function ComplaintDetailModal({
  complaintId,
  isOpen,
  onClose,
  onUpdated,
  onDeleted,
}) {
  const { user, refreshNotifications } = useAuth();
  const toast = useToast();

  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(false);
  const [staffList, setStaffList] = useState([]);

  // Action states
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('Medium');
  const [nextStatus, setNextStatus] = useState('In Progress');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [proofFiles, setProofFiles] = useState([]);
  const [savingAction, setSavingAction] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!isOpen || !complaintId) return;
    let active = true;
    setLoading(true);
    setConfirmDelete(false);
    setProofFiles([]);

    api.complaints
      .getById(complaintId)
      .then((res) => {
        if (!active) return;
        const c = res.complaint;
        setComplaint(c);
        setSelectedStaffId(c.assignedTo?._id || '');
        setSelectedPriority(c.priority || 'Medium');
        setNextStatus(c.status || 'In Progress');
        setResolutionNotes(c.resolutionNotes || '');
      })
      .catch((err) => {
        if (active) toast.error(err.message || 'Could not load complaint details.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    if (user?.role === 'admin') {
      api.users
        .list({ role: 'staff', status: 'active' })
        .then((res) => {
          if (active) setStaffList(res.users || []);
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [isOpen, complaintId, user?.role, toast]);

  const handleAssignStaff = async () => {
    if (!selectedStaffId || !complaint) {
      toast.error('Please select a staff member to assign.');
      return;
    }
    setSavingAction('assign');
    try {
      const res = await api.complaints.assign(complaint._id, { staffId: selectedStaffId });
      setComplaint(res.complaint);
      setNextStatus(res.complaint.status);
      toast.success(res.message);
      onUpdated?.(res.complaint);
      refreshNotifications();
    } catch (err) {
      toast.error(err.message || 'Failed to assign staff.');
    } finally {
      setSavingAction('');
    }
  };

  const handleUpdatePriority = async (newPriority) => {
    if (!complaint) return;
    setSelectedPriority(newPriority);
    setSavingAction('priority');
    try {
      const res = await api.complaints.updatePriority(complaint._id, { priority: newPriority });
      setComplaint(res.complaint);
      toast.success(res.message);
      onUpdated?.(res.complaint);
    } catch (err) {
      toast.error(err.message || 'Failed to update priority.');
    } finally {
      setSavingAction('');
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!complaint) return;

    setSavingAction('status');
    try {
      const fd = new FormData();
      fd.append('status', nextStatus);
      fd.append('resolutionNotes', resolutionNotes.trim());
      proofFiles.forEach((f) => fd.append('proofImages', f));

      const res = await api.complaints.updateStatus(complaint._id, fd);
      setComplaint(res.complaint);
      setProofFiles([]);
      toast.success(res.message);
      onUpdated?.(res.complaint);
      refreshNotifications();
    } catch (err) {
      toast.error(err.message || 'Failed to update complaint status.');
    } finally {
      setSavingAction('');
    }
  };

  const handleDelete = async () => {
    if (!complaint) return;
    setSavingAction('delete');
    try {
      const res = await api.complaints.remove(complaint._id);
      toast.success(res.message || 'Complaint removed.');
      onDeleted?.(complaint._id);
      onClose();
    } catch (err) {
      toast.error(err.message || 'Could not delete complaint.');
    } finally {
      setSavingAction('');
      setConfirmDelete(false);
    }
  };

  const canDelete =
    complaint &&
    (user?.role === 'admin' ||
      (user?.role === 'student' && complaint.status === 'Submitted'));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={complaint ? `${complaint.ticketNumber} · ${complaint.title}` : 'Complaint Details'}
      subtitle={
        complaint
          ? `${complaint.category} · Submitted ${formatDateTime(complaint.createdAt)}`
          : 'Loading record from MongoDB...'
      }
      maxWidth="max-w-3xl"
    >
      {loading || !complaint ? (
        <div className="space-y-4 animate-pulse py-4">
          <div className="h-6 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-20 w-full rounded-lg bg-slate-100 dark:bg-slate-800/70" />
          <div className="h-40 w-full rounded-lg bg-slate-100 dark:bg-slate-800/70" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Status & Metadata Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={complaint.status} size="md" />
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <PriorityIndicator priority={complaint.priority} />
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {complaint.category}
              </span>
            </div>

            {canDelete && (
              <div>
                {confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                      Confirm delete?
                    </span>
                    <button
                      type="button"
                      disabled={savingAction === 'delete'}
                      onClick={handleDelete}
                      className="px-2.5 py-1 rounded-md bg-rose-600 text-white text-xs font-medium hover:bg-rose-700 cursor-pointer"
                    >
                      {savingAction === 'delete' ? 'Deleting...' : 'Yes, Delete'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2.5 py-1 rounded-md text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    <FiTrash2 className="w-3.5 h-3.5" />
                    {user?.role === 'student' ? 'Withdraw Complaint' : 'Delete Complaint'}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Core Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <FiMapPin className="w-3.5 h-3.5" />
                Location
              </p>
              <p className="font-medium text-slate-900 dark:text-white">{complaint.location}</p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <FiUser className="w-3.5 h-3.5" />
                Submitted By
              </p>
              <p className="font-medium text-slate-900 dark:text-white">
                {complaint.student?.name || 'Student'}{' '}
                {complaint.student?.studentId && (
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    ({complaint.student.studentId})
                  </span>
                )}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <FiUserCheck className="w-3.5 h-3.5" />
                Assigned Staff
              </p>
              <p className="font-medium text-slate-900 dark:text-white">
                {complaint.assignedTo ? (
                  <>
                    {complaint.assignedTo.name}{' '}
                    <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                      · {complaint.assignedTo.departmentName || 'Department Staff'}
                    </span>
                  </>
                ) : (
                  <span className="text-slate-400 font-normal">Pending assignment</span>
                )}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <FiCalendar className="w-3.5 h-3.5" />
                Last Updated
              </p>
              <p className="font-medium text-slate-900 dark:text-white tabular-nums">
                {formatDateTime(complaint.updatedAt)}
              </p>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              Issue Description
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
              {complaint.description}
            </p>
          </div>

          {/* Submitted Evidence Photos */}
          {complaint.images?.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
                Submitted Evidence Photos
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {complaint.images.map((img, idx) => (
                  <div
                    key={`${img.url}-${idx}`}
                    className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 aspect-4/3 bg-slate-100 dark:bg-slate-950"
                  >
                    <SafeImage
                      src={img.url}
                      alt={img.filename || `Evidence photo ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Resolution Notes & Proof */}
          {(complaint.resolutionNotes || complaint.resolutionProof?.length > 0) && (
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 mb-2">
                <FiCheckCircle className="w-3.5 h-3.5" />
                Resolution Notes & Proof
              </h3>
              {complaint.resolutionNotes && (
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed mb-3">
                  {complaint.resolutionNotes}
                </p>
              )}
              {complaint.resolutionProof?.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {complaint.resolutionProof.map((img, idx) => (
                    <div
                      key={`${img.url}-${idx}`}
                      className="rounded-xl overflow-hidden border border-emerald-200/70 dark:border-emerald-500/30 aspect-4/3"
                    >
                      <SafeImage
                        src={img.url}
                        alt={img.filename || `Resolution proof ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Admin Dispatch & Priority Controls */}
          {user?.role === 'admin' && (
            <div className="pt-5 border-t border-slate-200/80 dark:border-slate-800 space-y-4">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Administration Controls
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 flex gap-2">
                  <select
                    value={selectedStaffId}
                    onChange={(e) => setSelectedStaffId(e.target.value)}
                    aria-label="Select department staff"
                    className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  >
                    <option value="">Select staff member to assign...</option>
                    {staffList.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name} ({s.departmentName || 'Staff'})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!selectedStaffId || savingAction === 'assign'}
                    onClick={handleAssignStaff}
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium whitespace-nowrap cursor-pointer"
                  >
                    {savingAction === 'assign' ? 'Assigning...' : 'Assign Staff'}
                  </button>
                </div>

                <div>
                  <select
                    value={selectedPriority}
                    disabled={savingAction === 'priority'}
                    onChange={(e) => handleUpdatePriority(e.target.value)}
                    aria-label="Change complaint priority"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  >
                    {ALL_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        Priority: {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Staff / Admin Status & Resolution Proof Form */}
          {(user?.role === 'staff' || user?.role === 'admin') && (
            <form
              onSubmit={handleStatusUpdate}
              className="pt-5 border-t border-slate-200/80 dark:border-slate-800 space-y-4"
            >
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Update Status & Resolution Proof
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Complaint Status
                  </label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                    Upload Proof of Resolution (Optional)
                  </label>
                  <label className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 text-slate-600 dark:text-slate-300 cursor-pointer">
                    <FiUploadCloud className="w-4 h-4 text-indigo-500 shrink-0" />
                    <span className="truncate">
                      {proofFiles.length
                        ? `${proofFiles.length} image(s) ready`
                        : 'Choose resolution image(s)'}
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={(e) => setProofFiles(Array.from(e.target.files || []).slice(0, 4))}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Resolution / Work Notes
                </label>
                <textarea
                  rows={3}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Document work performed, parts replaced, or follow-up instructions..."
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 resize-none"
                />
              </div>

              <div className="flex justify-end">
                <motion.button
                  type="submit"
                  disabled={savingAction === 'status'}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  className="px-4 py-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
                >
                  {savingAction === 'status' ? 'Saving Update...' : 'Save Status Update'}
                </motion.button>
              </div>
            </form>
          )}

          {/* Complaint Status History Timeline */}
          <div className="pt-5 border-t border-slate-200/80 dark:border-slate-800">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <FiClock className="w-4 h-4 text-indigo-500" />
              Activity History
            </h3>
            <ol className="space-y-4">
              {[...(complaint.timeline || [])].reverse().map((entry, idx) => (
                <li key={entry._id || idx} className="flex items-start gap-3">
                  <div className="mt-1.5 w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={entry.status} />
                      <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                        {entry.actorName}
                      </span>
                      <span className="text-xs text-slate-400 tabular-nums">
                        · {formatDateTime(entry.timestamp)}
                      </span>
                    </div>
                    {entry.note && (
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {entry.note}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </Modal>
  );
}
