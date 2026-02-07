"use client";

import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Bell } from "lucide-react";

export interface ToastNotification {
  id: string;
  title: string;
  body: string;
  onClick?: () => void;
}

interface ToastProps {
  notification: ToastNotification | null;
  onClose: () => void;
  duration?: number; // Auto-dismiss duration in ms (0 = no auto-dismiss)
}

const Toast: React.FC<ToastProps> = ({ 
  notification, 
  onClose, 
  duration = 5000 
}) => {
  useEffect(() => {
    if (notification && duration > 0) {
      const timer = setTimeout(() => {
        onClose();
      }, duration);

      return () => clearTimeout(timer);
    }
  }, [notification, duration, onClose]);

  const handleClick = () => {
    if (notification?.onClick) {
      notification.onClick();
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {notification && (
        <motion.div
          initial={{ opacity: 0, y: -50, x: "50%" }}
          animate={{ opacity: 1, y: 0, x: "50%" }}
          exit={{ opacity: 0, y: -50, x: "50%" }}
          className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] w-full max-w-md px-4"
        >
          <div
            onClick={handleClick}
            className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-2xl shadow-2xl p-4 cursor-pointer hover:shadow-xl transition-shadow"
          >
            <div className="flex items-start space-x-3">
              {/* Icon */}
              <div className="flex-shrink-0 w-10 h-10 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center">
                <Bell className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                  {notification.title}
                </h4>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2">
                  {notification.body}
                </p>
              </div>

              {/* Close Button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                className="flex-shrink-0 p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Progress bar for auto-dismiss */}
            {duration > 0 && (
              <motion.div
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: duration / 1000, ease: "linear" }}
                className="h-1 bg-indigo-500 rounded-full mt-3 origin-left"
              />
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Toast;
