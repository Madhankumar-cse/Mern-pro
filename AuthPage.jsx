import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FiArrowRight,
  FiCheckCircle,
  FiEye,
  FiEyeOff,
  FiLock,
  FiMail,
  FiMoon,
  FiShield,
  FiSun,
  FiTool,
  FiUser,
} from 'react-icons/fi';
import { BrandLogo } from '../components/BrandLogo.jsx';
import { SafeImage } from '../components/SafeImage.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const HERO_IMAGE = '/src/assets/images/campus_hero_architecture_1797490033278.jpg';

const DEMO_ACCOUNTS = [
  {
    roleLabel: 'Student',
    name: 'Aarav Mehta',
    email: 'student@campuscare.edu',
    password: 'Password@123',
    icon: FiUser,
    caption: 'Submit & track complaints',
  },
  {
    roleLabel: 'Department Staff',
    name: 'David Park',
    email: 'staff@campuscare.edu',
    password: 'Password@123',
    icon: FiTool,
    caption: 'Resolve assigned tasks',
  },
  {
    roleLabel: 'Campus Admin',
    name: 'Dr. Claire Sterling',
    email: 'admin@campuscare.edu',
    password: 'Password@123',
    icon: FiShield,
    caption: 'Analytics, users & dispatch',
  },
];

export function AuthPage() {
  const { login, register } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const toast = useToast();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    studentId: '',
    departmentName: '',
    hostelBlock: '',
    roomNumber: '',
  });

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errorMessage) setErrorMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'register' && form.name.trim().length < 2) {
      setErrorMessage('Please enter your full name.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const user = await login({ email: form.email.trim(), password: form.password });
        toast.success(`Signed in as ${user.name}`, 'Welcome back');
      } else {
        const user = await register({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          studentId: form.studentId.trim(),
          departmentName: form.departmentName.trim(),
          hostelBlock: form.hostelBlock.trim(),
          roomNumber: form.roomNumber.trim(),
        });
        toast.success(`Account created for ${user.name}`, 'Welcome to CampusCare');
      }
    } catch (err) {
      setErrorMessage(err.message || 'Authentication failed.');
      toast.error(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (account) => {
    setErrorMessage('');
    setDemoLoadingRole(account.roleLabel);
    try {
      const user = await login({ email: account.email, password: account.password });
      toast.success(`Signed in to ${account.roleLabel} workspace (${user.name})`);
    } catch (err) {
      setErrorMessage(err.message || 'Demo sign-in failed.');
      toast.error(err.message || 'Demo sign-in failed.');
    } finally {
      setDemoLoadingRole('');
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-slate-50 dark:bg-[#090D16] relative overflow-hidden">
      {/* Subtle Ambient Mesh */}
      <div className="pointer-events-none fixed inset-0 bg-campus-mesh opacity-70" />

      {/* Left Architectural Showcase Column */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative flex-col justify-between p-10 xl:p-14 overflow-hidden">
        <SafeImage
          src={HERO_IMAGE}
          alt="Modern university campus architectural courtyard at dusk"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-[#0B1021]/92 via-[#1E1B4B]/70 to-indigo-900/35" />

        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 text-white flex items-center justify-center">
              <FiShield className="w-4.5 h-4.5" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-white">
              CampusCare
            </span>
          </div>
          <span className="text-xs font-medium text-indigo-100/80">
            Smart Campus Operations Platform
          </span>
        </div>

        <div className="relative z-10 max-w-xl">
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="font-display text-4xl xl:text-5xl font-bold text-white tracking-tight leading-[1.12] [text-wrap:balance]"
          >
            Faster resolution for every campus facility issue.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4 text-base text-indigo-100/85 leading-relaxed max-w-lg"
          >
            Students submit issues with photo evidence in seconds. Administrators dispatch tasks
            by department priority. Maintenance staff log proof of completion with full audit
            trails.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 grid grid-cols-3 gap-6 pt-6 border-t border-white/15"
          >
            <div>
              <p className="font-display text-2xl font-bold text-white tabular-nums">6 Stages</p>
              <p className="text-xs text-indigo-100/75 mt-0.5">Live complaint tracking</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-white tabular-nums">7 Units</p>
              <p className="text-xs text-indigo-100/75 mt-0.5">Dedicated campus teams</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold text-white tabular-nums">3 Portals</p>
              <p className="text-xs text-indigo-100/75 mt-0.5">Student · Staff · Admin</p>
            </div>
          </motion.div>
        </div>

        <div className="relative z-10 flex items-center gap-6 text-xs text-indigo-100/75">
          <span className="inline-flex items-center gap-1.5">
            <FiCheckCircle className="w-3.5 h-3.5 text-emerald-400" />
            Verified photo evidence
          </span>
          <span className="inline-flex items-center gap-1.5">
            <FiCheckCircle className="w-3.5 h-3.5 text-emerald-400" />
            Automated status notifications
          </span>
        </div>
      </div>

      {/* Right Authentication Form Column */}
      <div className="lg:col-span-6 xl:col-span-5 relative z-10 flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-14 bg-white/90 dark:bg-[#0D1320]/95 backdrop-blur-md">
        <div className="absolute top-6 right-6">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {isDark ? <FiSun className="w-4 h-4" /> : <FiMoon className="w-4 h-4" />}
          </button>
        </div>

        <div className="w-full max-w-md mx-auto">
          <div className="lg:hidden mb-8">
            <BrandLogo size="lg" />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 mb-7">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMessage('');
              }}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all cursor-pointer ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMessage('');
              }}
              className={`flex-1 py-2 text-sm font-medium rounded-md transition-all cursor-pointer ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Student Registration
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={mode}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                {mode === 'login' ? 'Sign in to CampusCare' : 'Create your student account'}
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                {mode === 'login'
                  ? 'Enter your campus credentials or explore any role workspace below.'
                  : 'Register with your student details to submit and track campus requests.'}
              </p>

              {errorMessage && (
                <div className="mt-4 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-700 dark:text-rose-300">
                  {errorMessage}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {mode === 'register' && (
                  <>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                        Full Name
                      </label>
                      <div className="relative">
                        <FiUser className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          value={form.name}
                          onChange={(e) => updateField('name', e.target.value)}
                          placeholder="e.g., Jordan Patel"
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Student ID
                        </label>
                        <input
                          type="text"
                          value={form.studentId}
                          onChange={(e) => updateField('studentId', e.target.value)}
                          placeholder="CS-2026-4012"
                          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Department
                        </label>
                        <input
                          type="text"
                          value={form.departmentName}
                          onChange={(e) => updateField('departmentName', e.target.value)}
                          placeholder="Computer Science"
                          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Hostel Block
                        </label>
                        <input
                          type="text"
                          value={form.hostelBlock}
                          onChange={(e) => updateField('hostelBlock', e.target.value)}
                          placeholder="Oak Residence Hall"
                          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Room Number
                        </label>
                        <input
                          type="text"
                          value={form.roomNumber}
                          onChange={(e) => updateField('roomNumber', e.target.value)}
                          placeholder="B-214"
                          className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
                        />
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Campus Email
                  </label>
                  <div className="relative">
                    <FiMail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="name@campuscare.edu"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <FiLock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={form.password}
                      onChange={(e) => updateField('password', e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full pl-10 pr-10 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:border-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <motion.button
                  type="submit"
                  disabled={submitting}
                  whileHover={{ scale: 1.01 }}
                  whileTap={{ scale: 0.99 }}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 text-white text-sm font-semibold py-2.5 px-4 shadow-sm shadow-indigo-600/25 transition-all cursor-pointer"
                >
                  <span>
                    {submitting
                      ? mode === 'login'
                        ? 'Signing in...'
                        : 'Creating account...'
                      : mode === 'login'
                      ? 'Sign In'
                      : 'Create Student Account'}
                  </span>
                  <FiArrowRight className="w-4 h-4" />
                </motion.button>
              </form>
            </motion.div>
          </AnimatePresence>

          {/* Instant Role Preview Access */}
          {mode === 'login' && (
            <div className="mt-8 pt-6 border-t border-slate-200/80 dark:border-slate-800">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-3">
                Quick Sign-In (Seeded Role Accounts)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {DEMO_ACCOUNTS.map((account) => {
                  const Icon = account.icon;
                  const loading = demoLoadingRole === account.roleLabel;
                  return (
                    <motion.button
                      key={account.roleLabel}
                      type="button"
                      disabled={Boolean(demoLoadingRole) || submitting}
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleDemoLogin(account)}
                      className="text-left rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500/60 bg-slate-50/70 dark:bg-slate-900/70 p-3 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {loading ? 'Signing in...' : account.roleLabel}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                        {account.caption}
                      </p>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
