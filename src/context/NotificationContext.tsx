"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { useAuth } from "./AuthContext";
import {
  requestNotificationPermission,
  onMessageListener,
} from "@/lib/firebase";
import {
  registerFCMToken,
  fetchNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
  clearAllNotifications,
} from "@/lib/notifications";
import { Notification } from "@/components/layout/NotificationCard";
import Toast, { ToastNotification } from "@/components/layout/Toast";

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  toastNotification: ToastNotification | null;
  loading: boolean;
  requestPermission: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteOne: (id: string) => Promise<void>;
  clearAll: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(
  undefined
);

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      "useNotifications must be used within NotificationProvider"
    );
  }
  return context;
};

interface NotificationProviderProps {
  children: ReactNode;
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({
  children,
}) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [toastNotification, setToastNotification] =
    useState<ToastNotification | null>(null);
  const [loading, setLoading] = useState(false);
  const [fcmTokenRegistered, setFcmTokenRegistered] = useState(false);

  // Calculate unread count
  const unreadCount = notifications.filter((n) => !n.read).length;

  /**
   * Request notification permission and register FCM token
   */
  const requestPermission = useCallback(async () => {
    if (!user) {
      console.warn("User not logged in, cannot request notification permission");
      return;
    }

    try {
      const token = await requestNotificationPermission();

      if (token) {
        await registerFCMToken(token, user.id);
        setFcmTokenRegistered(true);
        console.log("✅ FCM token registered with backend");
      }
    } catch (error) {
      console.error("Error requesting notification permission:", error);
    }
  }, [user]);

  /**
   * Fetch notifications from backend
   */
  const refreshNotifications = useCallback(async () => {
    if (!user) return;

    setLoading(true);
    try {
      const data = await fetchNotifications();
      setNotifications(data);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  /**
   * Mark notification as read
   */
  const markAsRead = useCallback(async (id: string) => {
    try {
      await markNotificationAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  }, []);

  /**
   * Mark all notifications as read
   */
  const markAllAsRead = useCallback(async () => {
    try {
      await markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
    }
  }, []);

  /**
   * Delete notification
   */
  const deleteOne = useCallback(async (id: string) => {
    try {
      await deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch (error) {
      console.error("Error deleting notification:", error);
    }
  }, []);

  /**
   * Clear all notifications
   */
  const clearAll = useCallback(async () => {
    try {
      await clearAllNotifications();
      setNotifications([]);
    } catch (error) {
      console.error("Error clearing all notifications:", error);
    }
  }, []);

  /**
   * Initialize: Request permission and fetch notifications
   */
  useEffect(() => {
    if (user && !fcmTokenRegistered) {
      requestPermission();
    }
  }, [user, fcmTokenRegistered, requestPermission]);

  useEffect(() => {
    if (user) {
      refreshNotifications();
    }
  }, [user, refreshNotifications]);

  /**
   * Listen for foreground messages
   */
  useEffect(() => {
    if (!user) return;

    const unsubscribe = onMessageListener((payload) => {
      const { notification, data } = payload;

      // Show toast
      setToastNotification({
        id: Date.now().toString(),
        title: notification?.title || "New Notification",
        body: notification?.body || "",
        onClick: () => {
          // TODO: Navigate based on data
          if (data?.url) {
            window.location.href = data.url;
          }
        },
      });

      // Add to notification list
      const newNotification: Notification = {
        id: data?.notificationId || Date.now().toString(),
        type: data?.type || "MESSAGE_RECEIVED",
        title: notification?.title || "New Notification",
        body: notification?.body || "",
        data: data || {},
        read: false,
        createdAt: new Date(),
      };

      setNotifications((prev) => [newNotification, ...prev]);
    });

    return unsubscribe;
  }, [user]);

  const value: NotificationContextType = {
    notifications,
    unreadCount,
    toastNotification,
    loading,
    requestPermission,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    deleteOne,
    clearAll,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <Toast
        notification={toastNotification}
        onClose={() => setToastNotification(null)}
        duration={5000}
      />
    </NotificationContext.Provider>
  );
};
