import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiClock, FiEdit2, FiLayers, FiPlus, FiTrash2 } from 'react-icons/fi';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { Modal } from '../components/Modal.jsx';
import { TableSkeleton } from '../components/SkeletonLoader.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

const EMPTY_FORM = {
  categoryName: '',
  name: '',
  code: '',
  headName: '',
  contactEmail: '',
  slaHours: 24,
  description: '',
};

export function DepartmentsPage() {
  const toast = useToast();
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const loadDepartments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.departments.list();
      setDepartments(res.departments || []);
    } catch (err) {
      toast.error(err.message || 'Could not load categories.');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (dept) => {
    setEditingId(dept._id);
    setForm({
      categoryName: dept.categoryName || '',
      name: dept.name || '',
      code: dept.code || '',
      headName: dept.headName || '',
      contactEmail: dept.contactEmail || '',
      slaHours: dept.slaHours || 24,
      description: dept.description || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        const res = await api.departments.update(editingId, form);
        toast.success(res.message);
      } else {
        const res = await api.departments.create(form);
        toast.success(res.message);
      }
      setModalOpen(false);
      loadDepartments();
    } catch (err) {
      toast.error(err.message || 'Could not save category.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await api.departments.remove(id);
      toast.success(res.message);
      setDeleteId(null);
      loadDepartments();
    } catch (err) {
      toast.error(err.message || 'Could not delete category.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Complaint Categories & Departments
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Configure service categories, responsible campus departments, and SLA response targets.
          </p>
        </div>
        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <FiPlus className="w-4 h-4" />
          Add Category
        </motion.button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
          <TableSkeleton rows={6} />
        </div>
      ) : departments.length === 0 ? (
        <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
          <EmptyState
            icon={FiLayers}
            title="No categories configured"
            description="Create campus service departments so students can route complaints accurately."
            actionLabel="Add Category"
            onAction={openCreate}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {departments.map((dept, idx) => (
            <motion.div
              key={dept._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: idx * 0.04 }}
              className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                        {dept.categoryName}
                      </h2>
                      <span className="font-mono text-xs text-slate-400">· {dept.code}</span>
                    </div>
                    <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mt-0.5">
                      {dept.name}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(dept)}
                      aria-label={`Edit ${dept.categoryName}`}
                      className="p-1.5 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 cursor-pointer"
                    >
                      <FiEdit2 className="w-4 h-4" />
                    </button>
                    {deleteId === dept._id ? (
                      <button
                        type="button"
                        onClick={() => handleDelete(dept._id)}
                        className="px-2 py-1 rounded-md bg-rose-600 text-white text-xs font-medium cursor-pointer"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setDeleteId(dept._id)}
                        aria-label={`Delete ${dept.categoryName}`}
                        className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                      >
                        <FiTrash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {dept.description && (
                  <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {dept.description}
                  </p>
                )}
              </div>

              <div className="pt-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-3 tabular-nums">
                  <span>
                    <strong className="font-mono text-slate-900 dark:text-white">
                      {dept.complaintCount || 0}
                    </strong>{' '}
                    tickets
                  </span>
                  <span>·</span>
                  <span>
                    <strong className="font-mono text-slate-900 dark:text-white">
                      {dept.staffCount || 0}
                    </strong>{' '}
                    staff
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                  <FiClock className="w-3.5 h-3.5 text-indigo-500" />
                  {dept.slaHours}h SLA
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Category & Department' : 'Create Complaint Category'}
        subtitle="Categories appear immediately in the student submission form."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Category Label *
              </label>
              <input
                type="text"
                required
                value={form.categoryName}
                onChange={(e) => setForm((p) => ({ ...p, categoryName: e.target.value }))}
                placeholder="e.g., Security & Access"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Department Code *
              </label>
              <input
                type="text"
                required
                maxLength={12}
                value={form.code}
                onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                placeholder="e.g., SEC"
                className="w-full px-3 py-2 text-sm font-mono uppercase rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Responsible Department Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g., Campus Security & Smart Access Office"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Department Head
              </label>
              <input
                type="text"
                value={form.headName}
                onChange={(e) => setForm((p) => ({ ...p, headName: e.target.value }))}
                placeholder="Lead name"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Contact Email
              </label>
              <input
                type="email"
                value={form.contactEmail}
                onChange={(e) => setForm((p) => ({ ...p, contactEmail: e.target.value }))}
                placeholder="dept@campuscare.edu"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                SLA Target (Hours)
              </label>
              <input
                type="number"
                min={1}
                max={720}
                value={form.slaHours}
                onChange={(e) => setForm((p) => ({ ...p, slaHours: Number(e.target.value) }))}
                className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Scope Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              placeholder="Briefly describe the types of issues handled by this department..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white resize-none"
            />
          </div>

          <div className="pt-3 flex justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
            >
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Category'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
