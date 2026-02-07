/**
 * Notification API functions
 */

import { Notification } from "@/components/layout/NotificationCard";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

/**
 * Register FCM token with backend
 */
export async function registerFCMToken(
  token: string,
  userId: string
): Promise<void> {
  const accessToken = localStorage.getItem("accessToken");

  const response = await fetch(`${API_BASE_URL}/notifications/register-token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      fcmToken: token,
      platform: "web",
    }),
  });

  if (!response.ok) {
    throw new Error("Failed to register FCM token");
  }

  const data: ApiResponse<any> = await response.json();
  
  if (!data.success) {
    throw new Error(data.message || "Failed to register FCM token");
  }
}

/**
 * Fetch user notifications
 */
export async function fetchNotifications(): Promise<Notification[]> {
  const accessToken = localStorage.getItem("accessToken");

  const response = await fetch(`${API_BASE_URL}/notifications`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch notifications");
  }

  const data: ApiResponse<Notification[]> = await response.json();
  
  if (!data.success || !data.data) {
    throw new Error(data.message || "Failed to fetch notifications");
  }

  return data.data;
}

/**
 * Mark notification as read
 */
export async function markNotificationAsRead(notificationId: string): Promise<void> {
  const accessToken = localStorage.getItem("accessToken");

  const response = await fetch(
    `${API_BASE_URL}/notifications/${notificationId}/read`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error("Failed to mark notification as read");
  }

  const data: ApiResponse<any> = await response.json();
  
  if (!data.success) {
    throw new Error(data.message || "Failed to mark notification as read");
  }
}

/**
 * Mark all notifications as read
 */
export async function markAllNotificationsAsRead(): Promise<void> {
  const accessToken = localStorage.getItem("accessToken");

  const response = await fetch(`${API_BASE_URL}/notifications/read-all`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to mark all notifications as read");
  }

  const data: ApiResponse<any> = await response.json();
  
  if (!data.success) {
    throw new Error(data.message || "Failed to mark all notifications as read");
  }
}

/**
 * Delete notification
 */
export async function deleteNotification(notificationId: string): Promise<void> {
  const accessToken = localStorage.getItem("accessToken");

  const response = await fetch(`${API_BASE_URL}/notifications/${notificationId}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to delete notification");
  }

  const data: ApiResponse<any> = await response.json();
  
  if (!data.success) {
    throw new Error(data.message || "Failed to delete notification");
  }
}

/**
 * Clear all notifications
 */
export async function clearAllNotifications(): Promise<void> {
  const accessToken = localStorage.getItem("accessToken");

  const response = await fetch(`${API_BASE_URL}/notifications`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to clear all notifications");
  }

  const data: ApiResponse<any> = await response.json();
  
  if (!data.success) {
    throw new Error(data.message || "Failed to clear all notifications");
  }
}
