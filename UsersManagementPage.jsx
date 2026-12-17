import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  FiCheckCircle,
  FiPlus,
  FiSearch,
  FiSlash,
  FiTrash2,
  FiUserPlus,
} from 'react-icons/fi';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { Modal } from '../components/Modal.jsx';
import { TableSkeleton } from '../components/SkeletonLoader.jsx';
import { EmptyState } from '../components/EmptyState.jsx';

export function UsersManagementPage() {
  const toast = useToast();
  const [roleTab, setRoleTab] = useState('staff'); // 'staff' | 'student'
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);

  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'staff',
    departmentId: '',
    phone: '',
    studentId: '',
    hostelBlock: '',
    roomNumber: '',
  });

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.users.list({ role: roleTab, search: debouncedSearch });
      setUsers(res.users || []);
    } catch (err) {
      toast.error(err.message || 'Could not load users.');
    } finally {
      setLoading(false);
    }
  }, [roleTab, debouncedSearch, toast]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    api.departments
      .list()
      .then((res) => setDepartments(res.departments || []))
      .catch(() => {});
  }, []);

  const openCreateModal = () => {
    setForm({
      name: '',
      email: '',
      password: '',
      role: roleTab,
      departmentId: departments[0]?._id || '',
      phone: '',
      studentId: '',
      hostelBlock: '',
      roomNumber: '',
    });
    setCreateOpen(true);
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      toast.error('Please enter a valid full name.');
      return;
    }
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    setSaving(true);
    try {
      const res = await api.users.create(form);
      toast.success(res.message);
      setCreateOpen(false);
      loadUsers();
    } catch (err) {
      toast.error(err.message || 'Failed to create user.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (userItem) => {
    try {
      await api.users.update(userItem._id, { isActive: !userItem.isActive });
      toast.success(
        `${userItem.name} is now ${!userItem.isActive ? 'Active' : 'Deactivated'}.`
      );
      loadUsers();
    } catch (err) {
      toast.error(err.message || 'Failed to update user status.');
    }
  };

  const handleDeleteUser = async (userItem) => {
    try {
      const res = await api.users.remove(userItem._id);
      toast.success(res.message);
      setDeleteTarget(null);
      loadUsers();
    } catch (err) {
      toast.error(err.message || 'Failed to remove user.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Students & Staff Directory
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Manage department staff accounts, student records, and active campus access.
          </p>
        </div>
        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium px-4 py-2 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <FiPlus className="w-4 h-4" />
          Add {roleTab === 'staff' ? 'Staff Member' : 'Student'}
        </motion.button>
      </div>

      {/* Role Switcher + Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 self-start">
          <button
            type="button"
            onClick={() => setRoleTab('staff')}
            className={`px-4 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              roleTab === 'staff'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Department Staff
          </button>
          <button
            type="button"
            onClick={() => setRoleTab('student')}
            className={`px-4 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              roleTab === 'student'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Students
          </button>
        </div>

        <div className="relative sm:w-80">
          <FiSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${roleTab === 'staff' ? 'staff by name or dept...' : 'students by name, ID, hostel...'}`}
            className="w-full pl-10 pr-3.5 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/90 overflow-hidden">
        {loading ? (
          <TableSkeleton rows={5} />
        ) : users.length === 0 ? (
          <EmptyState
            icon={FiUserPlus}
            title={`No ${roleTab === 'staff' ? 'staff members' : 'students'} found`}
            description="Add a new account or clear your search filter to see existing records."
            actionLabel={`Add ${roleTab === 'staff' ? 'Staff Member' : 'Student'}`}
            onAction={openCreateModal}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pl-5 pr-3">Name & Email</th>
                  <th className="py-3 px-3">
                    {roleTab === 'staff' ? 'Department' : 'Student ID & Residence'}
                  </th>
                  <th className="py-3 px-3 text-right">
                    {roleTab === 'staff' ? 'Assigned / Resolved' : 'Complaints'}
                  </th>
                  <th className="py-3 px-3">Account Status</th>
                  <th className="py-3 pl-3 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {users.map((u) => (
                  <tr
                    key={u._id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3.5 pl-5 pr-3">
                      <p className="font-medium text-slate-900 dark:text-white">{u.name}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{u.email}</p>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-slate-600 dark:text-slate-300">
                      {roleTab === 'staff' ? (
                        <span>{u.department?.name || u.departmentName || 'General Staff'}</span>
                      ) : (
                        <div>
                          <span className="font-mono text-slate-800 dark:text-slate-200">
                            {u.studentId || '—'}
                          </span>
                          {(u.hostelBlock || u.roomNumber) && (
                            <span className="text-slate-500 dark:text-slate-400">
                              {' '}
                              · {u.hostelBlock} {u.roomNumber}
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
                      {roleTab === 'staff'
                        ? `${u.complaintsAssigned || 0} / ${u.complaintsResolved || 0}`
                        : u.complaintsSubmitted || 0}
                    </td>
                    <td className="py-3.5 px-3 text-xs">
                      <span
                        className={`inline-flex items-center gap-1.5 font-medium ${
                          u.isActive
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {u.isActive ? (
                          <FiCheckCircle className="w-3.5 h-3.5" />
                        ) : (
                          <FiSlash className="w-3.5 h-3.5" />
                        )}
                        {u.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                      {deleteTarget === u._id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u)}
                            className="px-2.5 py-1 rounded-md bg-rose-600 text-white text-xs font-medium hover:bg-rose-700 cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(null)}
                            className="px-2 py-1 text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(u)}
                            className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                          >
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u._id)}
                            aria-label={`Delete ${u.name}`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                          >
                            <FiTrash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Staff / Student Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title={`Add New ${form.role === 'staff' ? 'Department Staff' : 'Student'}`}
        subtitle="Credentials are hashed securely with bcrypt and stored in MongoDB."
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g., Samuel Rivera"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Role
              </label>
              <select
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              >
                <option value="staff">Department Staff</option>
                <option value="student">Student</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Campus Email *
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="name@campuscare.edu"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Initial Password *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                placeholder="Min 6 characters"
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {form.role === 'staff' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Assigned Department
                </label>
                <select
                  value={form.departmentId}
                  onChange={(e) => setForm((p) => ({ ...p, departmentId: e.target.value }))}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                >
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} ({d.categoryName})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Phone Number
                </label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+1 (555) 201-4490"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Student ID
                </label>
                <input
                  type="text"
                  value={form.studentId}
                  onChange={(e) => setForm((p) => ({ ...p, studentId: e.target.value }))}
                  placeholder="CS-2026-1009"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Hostel Block
                </label>
                <input
                  type="text"
                  value={form.hostelBlock}
                  onChange={(e) => setForm((p) => ({ ...p, hostelBlock: e.target.value }))}
                  placeholder="Oak Hall"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Room
                </label>
                <input
                  type="text"
                  value={form.roomNumber}
                  onChange={(e) => setForm((p) => ({ ...p, roomNumber: e.target.value }))}
                  placeholder="A-105"
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white"
                />
              </div>
            </div>
          )}

          <div className="pt-3 flex justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
            >
              {saving ? 'Creating...' : 'Create Account'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
