'use client';

import React from 'react';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import WorkspaceCard from '@/components/dashboard/WorkspaceCard';
import CreateWorkspaceModal from '@/components/modals/CreateWorkspaceModal';
import { motion } from 'framer-motion';
import { Plus, LayoutGrid } from 'lucide-react';

const SuperAdminDashboard = () => {
    const [isCreateWorkspaceModalOpen, setIsCreateWorkspaceModalOpen] = React.useState(false);
    const workspaces = [
        { name: 'MicroHack Core', members: 12, projects: 4, status: 'active' as const, lastActivity: '2 hours ago' },
        { name: 'Research Lab', members: 8, projects: 2, status: 'active' as const, lastActivity: '5 hours ago' },
        { name: 'Community Hub', members: 45, projects: 12, status: 'active' as const, lastActivity: '1 day ago' },
        { name: 'Alpha Prototype', members: 5, projects: 1, status: 'pending' as const, lastActivity: '3 days ago' },
        { name: 'Legacy Archive', members: 2, projects: 0, status: 'archived' as const, lastActivity: '2 months ago' },
        { name: 'Design Assets', members: 15, projects: 8, status: 'active' as const, lastActivity: '1 hour ago' },
    ];

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    };

    const itemVariants = {
        hidden: { y: 20, opacity: 0 },
        visible: {
            y: 0,
            opacity: 1
        }
    };

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex transition-colors duration-300">
            <Sidebar />

            <main className="flex-1 ml-64 min-w-0">
                <Header />

                <div className="p-8">
                    <div className="max-w-7xl mx-auto">
                        {/* Page Title & Actions */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
                            <div>
                                <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">Your workspaces</h1>
                                <p className="text-zinc-500 dark:text-zinc-400 mt-1">Manage and monitor all collaborative environments.</p>
                            </div>

                            <div className="flex items-center gap-3">
                                <button className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors">
                                    <LayoutGrid size={18} />
                                    <span>Configure View</span>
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

                        {/* Content Grid */}
                        <motion.div
                            variants={containerVariants}
                            initial="hidden"
                            animate="visible"
                            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
                        >
                            {workspaces.map((workspace, index) => (
                                <motion.div key={index} variants={itemVariants}>
                                    <WorkspaceCard {...workspace} />
                                </motion.div>
                            ))}
                        </motion.div>
                    </div>
                </div>
            </main>

            <CreateWorkspaceModal
                isOpen={isCreateWorkspaceModalOpen}
                onClose={() => setIsCreateWorkspaceModalOpen(false)}
            />
        </div>
    );
};

export default SuperAdminDashboard;
