import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { FiMapPin, FiTrash2, FiUploadCloud } from 'react-icons/fi';
import { Modal } from './Modal.jsx';
import { ALL_PRIORITIES } from './PriorityIndicator.jsx';
import { api } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';

const FALLBACK_CATEGORIES = [
  'Infrastructure',
  'Hostel',
  'Electricity',
  'Water',
  'Wi-Fi',
  'Cleanliness',
  'Other',
];

export function SubmitComplaintModal({ isOpen, onClose, onCreated }) {
  const toast = useToast();
  const [categories, setCategories] = useState(FALLBACK_CATEGORIES);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '',
    category: 'Infrastructure',
    priority: 'Medium',
    location: '',
    description: '',
  });
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);

  useEffect(() => {
    if (!isOpen) return;
    api.departments
      .list({ active: 'true' })
      .then((res) => {
        const names = (res.departments || []).map((d) => d.categoryName).filter(Boolean);
        if (names.length > 0) {
          setCategories(names);
          setForm((prev) =>
            names.includes(prev.category) ? prev : { ...prev, category: names[0] }
          );
        }
      })
      .catch(() => {
        setCategories(FALLBACK_CATEGORIES);
      });
  }, [isOpen]);

  useEffect(() => {
    return () => {
      previews.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, [previews]);

  const resetForm = () => {
    previews.forEach((p) => URL.revokeObjectURL(p.url));
    setForm({
      title: '',
      category: categories[0] || 'Infrastructure',
      priority: 'Medium',
      location: '',
      description: '',
    });
    setFiles([]);
    setPreviews([]);
    setError('');
  };

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;

    const valid = [];
    for (const file of selected) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        toast.error(`${file.name} is not a JPEG, PNG, or WebP image.`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name} exceeds the 5 MB upload limit.`);
        continue;
      }
      valid.push(file);
    }

    const combined = [...files, ...valid].slice(0, 4);
    const nextPreviews = combined.map((file) => ({
      name: file.name,
      url: URL.createObjectURL(file),
    }));
    previews.forEach((p) => URL.revokeObjectURL(p.url));
    setFiles(combined);
    setPreviews(nextPreviews);
    e.target.value = '';
  };

  const removeFile = (index) => {
    const target = previews[index];
    if (target) URL.revokeObjectURL(target.url);
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.title.trim().length < 5) {
      setError('Please enter a clear complaint title (at least 5 characters).');
      return;
    }
    if (form.location.trim().length < 3) {
      setError('Please specify the building, hostel, or room location.');
      return;
    }
    if (form.description.trim().length < 12) {
      setError('Please describe the issue in detail (at least 12 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', form.title.trim());
      fd.append('category', form.category);
      fd.append('priority', form.priority);
      fd.append('location', form.location.trim());
      fd.append('description', form.description.trim());
      files.forEach((file) => fd.append('images', file));

      const data = await api.complaints.create(fd);
      toast.success(data.message || 'Complaint submitted successfully.');
      resetForm();
      onCreated?.(data.complaint);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not submit complaint.');
      toast.error(err.message || 'Could not submit complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        resetForm();
        onClose();
      }}
      title="Submit Campus Complaint"
      subtitle="Provide accurate details and photos to speed up departmental dispatch."
      maxWidth="max-w-2xl"
    >
      <form id="submit-complaint-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Complaint Title *
          </label>
          <input
            type="text"
            required
            maxLength={140}
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            placeholder="e.g., Overhead projector power socket unresponsive in Lab 302"
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Category *
            </label>
            <select
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Urgency / Priority
            </label>
            <select
              value={form.priority}
              onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            >
              {ALL_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Exact Campus Location *
          </label>
          <div className="relative">
            <FiMapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              maxLength={140}
              value={form.location}
              onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
              placeholder="e.g., Oak Residence Hall, 3rd Floor Corridor near B-304"
              className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Detailed Description *
          </label>
          <textarea
            rows={4}
            required
            maxLength={2000}
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="Describe when the issue started, what is affected, and any safety concerns..."
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500 resize-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Photo Attachments (Optional · up to 4 images, max 5 MB each)
          </label>
          <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 bg-slate-50/70 dark:bg-slate-950/60 px-4 py-6 transition-colors cursor-pointer">
            <FiUploadCloud className="w-6 h-6 text-indigo-500 mb-2" />
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Click to upload inspection photos
            </span>
            <span className="text-xs text-slate-400 mt-0.5">JPEG, PNG, or WebP</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleFileSelect}
              className="hidden"
            />
          </label>

          {previews.length > 0 && (
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {previews.map((item, idx) => (
                <div
                  key={item.url}
                  className="relative group rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 aspect-4/3"
                >
                  <img
                    src={item.url}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    aria-label="Remove image"
                    className="absolute top-1.5 right-1.5 p-1.5 rounded-md bg-slate-950/70 text-white hover:bg-rose-600 transition-colors cursor-pointer"
                  >
                    <FiTrash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              resetForm();
              onClose();
            }}
            className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <motion.button
            type="submit"
            disabled={submitting}
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.99 }}
            className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Submit Complaint'}
          </motion.button>
        </div>
      </form>
    </Modal>
  );
}
