"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Bell, Send, CheckCircle, AlertCircle } from "lucide-react";

const NotificationTest = () => {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const testTypes = [
    { id: 0, name: "Welcome", icon: "🎉" },
    { id: 1, name: "Task Assigned", icon: "📝" },
    { id: 2, name: "New Message", icon: "💬" },
    { id: 3, name: "Sprint Update", icon: "⚡" },
    { id: 4, name: "Task Complete", icon: "✅" },
  ];

  const sendTestNotification = async (type?: number) => {
    setLoading(true);
    setResult(null);

    try {
      const token = localStorage.getItem("token");
      
      // Get userId from localStorage if available (for non-authenticated testing)
      let userId = null;
      try {
        const userStr = localStorage.getItem("user");
        if (userStr) {
          const user = JSON.parse(userStr);
          userId = user.id;
        }
      } catch (e) {
        console.error("Failed to parse user from localStorage", e);
      }

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      
      // Add auth token if available
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }

      const body: { type?: number; userId?: string } = {};
      if (type !== undefined) body.type = type;
      if (userId && !token) body.userId = userId; // Only send userId if not authenticated

      const response = await fetch("http://localhost:3000/api/notifications/test", {
        method: "POST",
        headers,
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (response.ok) {
        setResult({
          type: "success",
          message: `Test notification sent! Check your notification panel.`,
        });
      } else {
        setResult({
          type: "error",
          message: data.error || "Failed to send test notification",
        });
      }
    } catch (error) {
      setResult({
        type: "error",
        message: "Network error. Make sure the server is running.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl border border-zinc-200 dark:border-zinc-800 p-8">
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-indigo-600 flex items-center justify-center">
            <Bell className="text-white" size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
              Notification Testing
            </h2>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Test your notification system with different notification types
            </p>
          </div>
        </div>

        {/* Result Message */}
        {result && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mb-6 p-4 rounded-xl flex items-start space-x-3 ${
              result.type === "success"
                ? "bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-900"
                : "bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900"
            }`}
          >
            {result.type === "success" ? (
              <CheckCircle className="text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" size={20} />
            ) : (
              <AlertCircle className="text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" size={20} />
            )}
            <div className="flex-1">
              <p
                className={`text-sm font-medium ${
                  result.type === "success"
                    ? "text-green-900 dark:text-green-100"
                    : "text-red-900 dark:text-red-100"
                }`}
              >
                {result.message}
              </p>
            </div>
          </motion.div>
        )}

        {/* Random Test Button */}
        <div className="mb-8">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => sendTestNotification()}
            disabled={loading}
            className="w-full flex items-center justify-center space-x-2 px-6 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-semibold shadow-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send size={20} />
            <span>{loading ? "Sending..." : "Send Random Test Notification"}</span>
          </motion.button>
        </div>

        {/* Specific Test Types */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 mb-3">
            Or choose a specific type:
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {testTypes.map((test) => (
              <motion.button
                key={test.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => sendTestNotification(test.id)}
                disabled={loading}
                className="flex items-center space-x-3 px-4 py-3 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-750 border border-zinc-200 dark:border-zinc-700 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="text-2xl">{test.icon}</span>
                <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  {test.name}
                </span>
              </motion.button>
            ))}
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-xl">
          <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-2">
            How to test:
          </h4>
          <ol className="text-sm text-blue-800 dark:text-blue-200 space-y-1 list-decimal list-inside">
            <li>Make sure you're logged in and have registered for notifications</li>
            <li>Click any button above to send a test notification</li>
            <li>Check the notification bell icon in the top right corner</li>
            <li>You should see a new notification appear</li>
            <li>If using Firebase, you may also receive a push notification</li>
          </ol>
        </div>
      </div>
    </div>
  );
};

export default NotificationTest;
