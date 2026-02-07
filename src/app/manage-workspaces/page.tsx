'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from "next/navigation";
import { useAuth } from '@/context/AuthContext';
import Sidebar from '@/components/layout/Sidebar';
import AdminSidebar from '@/components/layout/admin/AdminSidebar';
import Header from '@/components/layout/Header';
import { motion, AnimatePresence } from 'framer-motion';
import { Edit2, Trash2, Mail, Briefcase, Users, Loader2, AlertCircle, RefreshCw, Plus } from 'lucide-react';
import { api, Space, SpaceMember } from '@/lib/api';
import CreateWorkspaceModal from '@/components/modals/CreateWorkspaceModal';

interface SpaceWithMembers extends Space {
    members?: SpaceMember[];
    _count?: {
        members: number;
    };
}

const ManageWorkspacesPage = () => {
    const router = useRouter();
    const { user, isLoading: authLoading } = useAuth();
    const isSuperAdmin = user?.role === "SUPERADMIN";
    const isAdmin = user?.role === "ADMIN";
    const SidebarComponent = isSuperAdmin ? Sidebar : AdminSidebar;
    
    const [workspaces, setWorkspaces] = useState<SpaceWithMembers[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [expandedWorkspace, setExpandedWorkspace] = useState<string | null>(null);
    const [workspaceMembers, setWorkspaceMembers] = useState<Record<string, SpaceMember[]>>({});
    const [loadingMembers, setLoadingMembers] = useState<string | null>(null);
    const [deletingWorkspace, setDeletingWorkspace] = useState<string | null>(null);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

    useEffect(() => {
        // Only allow SUPERADMIN and ADMIN
        if (!authLoading && user && !["SUPERADMIN", "ADMIN"].includes(user.role)) {
            router.push("/dashboard");
            return;
        }

        if (!authLoading && user && (isSuperAdmin || isAdmin)) {
            fetchWorkspaces();
        }
    }, [authLoading, user, isSuperAdmin, isAdmin, router]);

    const fetchWorkspaces = async () => {
        setIsLoading(true);
        setError('');
        try {
            const response = await api.getSpaces(1, 50);
            if (response.success) {
                setWorkspaces(response.data);
            } else {
                setError('Failed to load workspaces');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load workspaces');
        } finally {
            setIsLoading(false);
        }
    };

    const fetchMembers = async (spaceId: string) => {
        if (workspaceMembers[spaceId]) {
            // Already loaded
            return;
        }
        setLoadingMembers(spaceId);
        try {
            const response = await api.getSpaceMembers(spaceId);
            if (response.success && response.data) {
                setWorkspaceMembers(prev => ({
                    ...prev,
                    [spaceId]: response.data || []
                }));
            }
        } catch (err) {
            console.error('Failed to load members:', err);
        } finally {
            setLoadingMembers(null);
        }
    };

    const handleToggleExpand = (spaceId: string) => {
        if (expandedWorkspace === spaceId) {
            setExpandedWorkspace(null);
        } else {
            setExpandedWorkspace(spaceId);
            fetchMembers(spaceId);
        }
    };

    const handleDeleteWorkspace = async (spaceId: string) => {
        if (!confirm('Are you sure you want to delete this workspace? This action cannot be undone.')) {
            return;
        }
        setDeletingWorkspace(spaceId);
        try {
            const response = await api.deleteSpace(spaceId);
            if (response.success) {
                setWorkspaces(prev => prev.filter(w => w.id !== spaceId));
            }
        } catch (err) {
            console.error('Failed to delete workspace:', err);
            alert('Failed to delete workspace');
        } finally {
            setDeletingWorkspace(null);
        }
    };

    const handleWorkspaceCreated = (space: Space) => {
        setWorkspaces(prev => [space, ...prev]);
    };

    const getRoleBadgeColor = (role?: string | null) => {
        switch (role) {
            case 'PRODUCT_OWNER': return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400';
            case 'SCRUM_MASTER': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
            case 'DEVELOPER': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
            default: return 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400';
        }
    };

    const formatRole = (role?: string | null) => {
        if (!role) return 'Member';
        return role.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
    };

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex transition-colors duration-300">
            <SidebarComponent />

            <main className="flex-1 ml-64 min-w-0">
                <Header showSearch />

                <div className="p-8">
                    <div className="max-w-5xl mx-auto">
                        {/* Header */}
                        <div className="flex items-center justify-between mb-10">
                            <div>
                                <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">Manage Workspaces</h1>
                                <p className="text-zinc-500 dark:text-zinc-400 mt-1">View, edit, or remove existing collaborative environments.</p>
                            </div>
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={fetchWorkspaces}
                                    className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-sm font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                                >
                                    <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
                                    Refresh
                                </button>
                                <button
                                    onClick={() => setIsCreateModalOpen(true)}
                                    className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors shadow-lg shadow-indigo-200 dark:shadow-indigo-900/30"
                                >
                                    <Plus size={18} />
                                    Create Workspace
                                </button>
                            </div>
                        </div>

                        {/* Error Message */}
                        {error && (
                            <div className="mb-6 p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-2xl flex items-center gap-3 text-red-600 dark:text-red-400">
                                <AlertCircle size={20} />
                                <span className="text-sm font-medium">{error}</span>
                            </div>
                        )}

                        {/* Loading State */}
                        {isLoading ? (
                            <div className="flex items-center justify-center py-20">
                                <div className="text-center">
                                    <Loader2 className="animate-spin mx-auto mb-4 text-indigo-600" size={32} />
                                    <p className="text-zinc-500 dark:text-zinc-400">Loading workspaces...</p>
                                </div>
                            </div>
                        ) : workspaces.length === 0 ? (
                            <div className="text-center py-20">
                                <div className="w-20 h-20 bg-zinc-100 dark:bg-zinc-900 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <Briefcase size={32} className="text-zinc-400" />
                                </div>
                                <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mb-2">No Workspaces Yet</h3>
                                <p className="text-zinc-500 dark:text-zinc-400 mb-6">Create your first workspace to get started.</p>
                                <button
                                    onClick={() => setIsCreateModalOpen(true)}
                                    className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors"
                                >
                                    <Plus size={18} />
                                    Create Workspace
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-6 pb-20">
                                {workspaces.map((workspace) => (
                                    <motion.div
                                        key={workspace.id}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="group relative bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-[32px] p-8 transition-all hover:shadow-xl hover:shadow-zinc-200/50 dark:hover:shadow-none"
                                    >
                                        {/* Header */}
                                        <div className="flex justify-between items-start mb-6">
                                            <div>
                                                <div className="flex items-center gap-3 mb-2">
                                                    <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                                                        <Briefcase size={20} />
                                                    </div>
                                                    <h3 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
                                                        {workspace.name}
                                                    </h3>
                                                </div>
                                                <div className="flex items-center gap-3">
                                                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                                                        workspace.methodology === 'SCRUM' 
                                                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' 
                                                            : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                                                    }`}>
                                                        {workspace.methodology}
                                                    </span>
                                                    {workspace.owner && (
                                                        <span className="text-xs text-zinc-500">
                                                            Owner: {workspace.owner.name}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => handleToggleExpand(workspace.id)}
                                                    className="flex items-center gap-2 px-4 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 rounded-xl transition-all font-semibold text-sm"
                                                >
                                                    <Users size={16} />
                                                    <span>{expandedWorkspace === workspace.id ? 'Hide' : 'Show'} Members</span>
                                                </button>
                                                <button
                                                    onClick={() => handleDeleteWorkspace(workspace.id)}
                                                    disabled={deletingWorkspace === workspace.id}
                                                    className="p-2 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all disabled:opacity-50"
                                                >
                                                    {deletingWorkspace === workspace.id ? (
                                                        <Loader2 size={20} className="animate-spin" />
                                                    ) : (
                                                        <Trash2 size={20} />
                                                    )}
                                                </button>
                                            </div>
                                        </div>

                                        {/* Members List (Expandable) */}
                                        <AnimatePresence>
                                            {expandedWorkspace === workspace.id && (
                                                <motion.div
                                                    initial={{ opacity: 0, height: 0 }}
                                                    animate={{ opacity: 1, height: 'auto' }}
                                                    exit={{ opacity: 0, height: 0 }}
                                                    className="overflow-hidden"
                                                >
                                                    <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
                                                        {loadingMembers === workspace.id ? (
                                                            <div className="flex items-center justify-center py-8">
                                                                <Loader2 className="animate-spin text-zinc-400" size={24} />
                                                            </div>
                                                        ) : workspaceMembers[workspace.id]?.length === 0 ? (
                                                            <div className="text-center py-8 text-zinc-500">
                                                                No members yet
                                                            </div>
                                                        ) : (
                                                            <div className="space-y-3">
                                                                {workspaceMembers[workspace.id]?.map((member) => (
                                                                    <div
                                                                        key={member.id}
                                                                        className="flex flex-col md:flex-row md:items-center justify-between p-5 bg-zinc-50 dark:bg-zinc-950/50 border border-zinc-100 dark:border-zinc-800/50 rounded-2xl transition-colors hover:border-indigo-200 dark:hover:border-indigo-900/30"
                                                                    >
                                                                        <div className="flex items-center gap-4">
                                                                            <div className="w-10 h-10 rounded-full bg-white dark:bg-zinc-900 flex items-center justify-center border border-zinc-200 dark:border-zinc-800 text-indigo-600 dark:text-indigo-400 font-bold">
                                                                                {member.user?.name?.charAt(0).toUpperCase() || 'U'}
                                                                            </div>
                                                                            <div>
                                                                                <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                                                                                    {member.user?.name || 'Unknown User'}
                                                                                </p>
                                                                                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                                                                    {member.user?.email || 'No email'}
                                                                                </p>
                                                                            </div>
                                                                        </div>
                                                                        <span className={`mt-2 md:mt-0 inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold ${getRoleBadgeColor(member.scrumRole)}`}>
                                                                            {formatRole(member.scrumRole)}
                                                                        </span>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </motion.div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </main>

            <CreateWorkspaceModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onSuccess={handleWorkspaceCreated}
            />
        </div>
    );
};

export default ManageWorkspacesPage;
