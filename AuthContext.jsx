import { createContext, useCallback, useContext, useState } from 'react';
import { api, setAuthToken } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);

  const refreshNotifications = useCallback(async () => {
    try {
      const data = await api.notifications.list();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Ignore background fetch errors when signed out
    }
  }, []);

  const login = useCallback(
    async (credentials) => {
      const data = await api.auth.login(credentials);
      setAuthToken(data.token);
      setUser(data.user);
      await refreshNotifications();
      return data.user;
    },
    [refreshNotifications]
  );

  const register = useCallback(
    async (payload) => {
      const data = await api.auth.register(payload);
      setAuthToken(data.token);
      setUser(data.user);
      await refreshNotifications();
      return data.user;
    },
    [refreshNotifications]
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setNotifications([]);
    setUnreadCount(0);
  }, []);

  const refreshUser = useCallback(async () => {
    const data = await api.auth.me();
    setUser(data.user);
    return data.user;
  }, []);

  const markNotificationRead = useCallback(async (id) => {
    await api.notifications.markRead(id);
    setNotifications((prev) =>
      prev.map((item) => (item._id === id ? { ...item, isRead: true } : item))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    await api.notifications.markAllRead();
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setUnreadCount(0);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser,
        notifications,
        unreadCount,
        refreshNotifications,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
