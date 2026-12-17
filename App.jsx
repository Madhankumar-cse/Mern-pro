import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { DashboardLayout } from './layouts/DashboardLayout.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { DashboardOverview } from './pages/DashboardOverview.jsx';
import { ComplaintsPage } from './pages/ComplaintsPage.jsx';
import { UsersManagementPage } from './pages/UsersManagementPage.jsx';
import { DepartmentsPage } from './pages/DepartmentsPage.jsx';
import { ReportsPage } from './pages/ReportsPage.jsx';
import { NotificationsPage } from './pages/NotificationsPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { SubmitComplaintModal } from './components/SubmitComplaintModal.jsx';
import { ComplaintDetailModal } from './components/ComplaintDetailModal.jsx';

function AuthenticatedWorkspace() {
  const { user, refreshNotifications } = useAuth();

  const [activePage, setActivePage] = useState('dashboard');
  const [complaintInitialStatus, setComplaintInitialStatus] = useState('All');
  const [globalSearch, setGlobalSearch] = useState('');
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [selectedComplaintId, setSelectedComplaintId] = useState(null);
  const [refreshSignal, setRefreshSignal] = useState(0);

  // Reset to dashboard when user switches accounts
  useEffect(() => {
    setActivePage('dashboard');
    setGlobalSearch('');
    setComplaintInitialStatus('All');
    setSelectedComplaintId(null);
  }, [user?._id]);

  const handleNavigate = useCallback((pageId, options = {}) => {
    if (options.status) {
      setComplaintInitialStatus(options.status);
    } else if (pageId === 'complaints') {
      setComplaintInitialStatus('All');
    }
    setActivePage(pageId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const triggerDataRefresh = useCallback(() => {
    setRefreshSignal((prev) => prev + 1);
    refreshNotifications();
  }, [refreshNotifications]);

  const renderPage = () => {
    switch (activePage) {
      case 'complaints':
        return (
          <ComplaintsPage
            initialStatus={complaintInitialStatus}
            globalSearch={globalSearch}
            refreshSignal={refreshSignal}
            onOpenSubmitModal={() => setSubmitModalOpen(true)}
            onSelectComplaint={(id) => setSelectedComplaintId(id)}
          />
        );
      case 'users':
        return user?.role === 'admin' ? (
          <UsersManagementPage />
        ) : (
          <DashboardOverview
            refreshSignal={refreshSignal}
            onNavigate={handleNavigate}
            onOpenSubmitModal={() => setSubmitModalOpen(true)}
            onSelectComplaint={(id) => setSelectedComplaintId(id)}
          />
        );
      case 'departments':
        return user?.role === 'admin' ? (
          <DepartmentsPage />
        ) : (
          <DashboardOverview
            refreshSignal={refreshSignal}
            onNavigate={handleNavigate}
            onOpenSubmitModal={() => setSubmitModalOpen(true)}
            onSelectComplaint={(id) => setSelectedComplaintId(id)}
          />
        );
      case 'reports':
        return user?.role === 'admin' ? (
          <ReportsPage onSelectComplaint={(id) => setSelectedComplaintId(id)} />
        ) : (
          <DashboardOverview
            refreshSignal={refreshSignal}
            onNavigate={handleNavigate}
            onOpenSubmitModal={() => setSubmitModalOpen(true)}
            onSelectComplaint={(id) => setSelectedComplaintId(id)}
          />
        );
      case 'notifications':
        return <NotificationsPage onSelectComplaint={(id) => setSelectedComplaintId(id)} />;
      case 'profile':
        return <ProfilePage />;
      case 'dashboard':
      default:
        return (
          <DashboardOverview
            refreshSignal={refreshSignal}
            onNavigate={handleNavigate}
            onOpenSubmitModal={() => setSubmitModalOpen(true)}
            onSelectComplaint={(id) => setSelectedComplaintId(id)}
          />
        );
    }
  };

  return (
    <DashboardLayout
      activePage={activePage}
      onNavigate={handleNavigate}
      globalSearch={globalSearch}
      onGlobalSearchChange={(val) => {
        setGlobalSearch(val);
        if (val.trim() && activePage !== 'complaints') {
          setActivePage('complaints');
        }
      }}
      onOpenSubmitModal={() => setSubmitModalOpen(true)}
      onOpenComplaintById={(id) => setSelectedComplaintId(id)}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={activePage}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        >
          {renderPage()}
        </motion.div>
      </AnimatePresence>

      <SubmitComplaintModal
        isOpen={submitModalOpen}
        onClose={() => setSubmitModalOpen(false)}
        onCreated={triggerDataRefresh}
      />

      <ComplaintDetailModal
        complaintId={selectedComplaintId}
        isOpen={Boolean(selectedComplaintId)}
        onClose={() => setSelectedComplaintId(null)}
        onUpdated={triggerDataRefresh}
        onDeleted={triggerDataRefresh}
      />
    </DashboardLayout>
  );
}

function AppRouter() {
  const { isAuthenticated } = useAuth();
  return (
    <AnimatePresence mode="wait">
      {isAuthenticated ? (
        <motion.div
          key="workspace"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
        >
          <AuthenticatedWorkspace />
        </motion.div>
      ) : (
        <motion.div
          key="auth"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
        >
          <AuthPage />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <AppRouter />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
