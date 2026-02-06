"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminSidebar from "@/components/layout/admin/AdminSidebar";
import Header from "@/components/layout/Header";
import WorkspaceCard from "@/components/dashboard/WorkspaceCard";
import CreateWorkspaceModal from "@/components/modals/CreateWorkspaceModal";
import { motion } from "framer-motion";
import { Plus, Loader2, RefreshCw, Briefcase } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { api, Space } from "@/lib/api";

const AdminDashboard = () => {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const [isCreateWorkspaceModalOpen, setIsCreateWorkspaceModalOpen] =
    React.useState(false);
  const [workspaces, setWorkspaces] = useState<Space[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authLoading && user) {
      if (user.role === "SUPERADMIN") {
        router.push("/superadmin");
        return;
      }
      if (user.role === "USER") {
        // USER stays on admin page but with limited access
        return;
      }
      // ADMIN - fetch workspaces
      fetchWorkspaces();
    }
  }, [authLoading, user, router]);

  const fetchWorkspaces = async () => {
    setIsLoading(true);
    setError("");
    try {
      // Use getMySpaces for admin (shows spaces they own or are members of)
      const response = await api.getMySpaces();
      if (response.success && response.data) {
        setWorkspaces(response.data);
      } else {
        setError("Failed to load workspaces");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load workspaces"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleWorkspaceCreated = (space: Space) => {
    setWorkspaces((prev) => [space, ...prev]);
  };

  const handleWorkspaceDeleted = (id: string) => {
    setWorkspaces((prev) => prev.filter((w) => w.id !== id));
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 },
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-zinc-500 dark:text-zinc-400 font-medium">
            Loading...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex transition-colors duration-300">
      <AdminSidebar />

      <main className="flex-1 ml-64 min-w-0">
        <Header />

        <div className="p-8">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
              <div>
                <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
                  Admin Dashboard
                </h1>
                <p className="text-zinc-500 dark:text-zinc-400 mt-1">
                  Manage and monitor your team&apos;s collaborative
                  environments.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={fetchWorkspaces}
                  disabled={isLoading}
                  className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50"
                >
                  <RefreshCw
                    size={18}
                    className={isLoading ? "animate-spin" : ""}
                  />
                  <span>Refresh</span>
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setIsCreateWorkspaceModalOpen(true)}
                  className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-200 dark:shadow-indigo-900/20 transition-all"
                >
                  <Plus size={18} />
                  <span>New Workspace</span>
                </motion.button>
              </div>
            </div>

            {/* Loading State */}
            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <div className="text-center">
                  <Loader2
                    className="animate-spin mx-auto mb-4 text-indigo-600"
                    size={32}
                  />
                  <p className="text-zinc-500 dark:text-zinc-400">
                    Loading workspaces...
                  </p>
                </div>
              </div>
            ) : error ? (
              <div className="text-center py-20">
                <div className="w-20 h-20 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Briefcase size={32} className="text-red-500" />
                </div>
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                  Failed to Load
                </h3>
                <p className="text-zinc-500 dark:text-zinc-400 mb-6">{error}</p>
                <button
                  onClick={fetchWorkspaces}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors"
                >
                  <RefreshCw size={18} />
                  Try Again
                </button>
              </div>
            ) : workspaces.length === 0 ? (
              <div className="text-center py-20">
                <div className="w-20 h-20 bg-zinc-100 dark:bg-zinc-900 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Briefcase size={32} className="text-zinc-400" />
                </div>
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                  No Workspaces Yet
                </h3>
                <p className="text-zinc-500 dark:text-zinc-400 mb-6">
                  Create your first workspace to get started.
                </p>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setIsCreateWorkspaceModalOpen(true)}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors"
                >
                  <Plus size={18} />
                  Create Workspace
                </motion.button>
              </div>
            ) : (
              <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
              >
                {workspaces.map((workspace) => (
                  <motion.div key={workspace.id} variants={itemVariants}>
                    <WorkspaceCard
                      workspace={workspace}
                      onDelete={handleWorkspaceDeleted}
                    />
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>
        </div>
      </main>

      <CreateWorkspaceModal
        isOpen={isCreateWorkspaceModalOpen}
        onClose={() => setIsCreateWorkspaceModalOpen(false)}
        onSuccess={handleWorkspaceCreated}
      />
    </div>
  );
};

export default AdminDashboard;
