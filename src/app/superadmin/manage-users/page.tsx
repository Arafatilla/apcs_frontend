'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import { motion } from 'framer-motion';
import { Trash2, Shield, User as UserIcon, Plus, RefreshCw, AlertCircle, Crown } from 'lucide-react';
import DeleteUserModal from '@/components/modals/DeleteUserModal';
import CreateUserModal from '@/components/modals/CreateUserModal';
import { useAuth } from '@/context/AuthContext';
import { api, User } from '@/lib/api';

const ManageUsersPage = () => {
    const router = useRouter();
    const { user: currentUser, isAuthenticated, isLoading: authLoading, isSuperAdmin } = useAuth();
    
    const [users, setUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');
    const [filter, setFilter] = useState<'all' | 'ADMIN' | 'USER'>('all');
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [userToDelete, setUserToDelete] = useState<{ id: string; email: string } | null>(null);

    const fetchUsers = useCallback(async () => {
        setIsLoading(true);
        setError('');
        try {
            const response = await api.getUsers(1, 100);
            if (response.success && response.data) {
                setUsers(response.data);
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to fetch users');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        // Only redirect non-admin/non-superadmin users
        if (!authLoading && currentUser && !['SUPERADMIN', 'ADMIN'].includes(currentUser.role)) {
            router.push('/dashboard');
            return;
        }

        // Fetch users when authenticated (SuperAdmin is always authenticated)
        if (!authLoading && isAuthenticated) {
            fetchUsers();
        }
    }, [authLoading, isAuthenticated, currentUser, router, fetchUsers]);

    const filteredUsers = users.filter(user =>
        filter === 'all' ? true : user.role === filter
    );

    const handleDeleteClick = (user: User) => {
        setUserToDelete({ id: user.id, email: user.email });
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = async () => {
        if (userToDelete) {
            try {
                await api.deleteUser(userToDelete.id);
                setUsers(users.filter(u => u.id !== userToDelete.id));
                setIsDeleteModalOpen(false);
                setUserToDelete(null);
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to delete user');
            }
        }
    };

    const getInitials = (name: string, email: string) => {
        if (name) {
            return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
        }
        return email.substring(0, 2).toUpperCase();
    };

    const getRoleIcon = (role: string) => {
        switch (role) {
            case 'SUPERADMIN':
                return <Crown size={14} className="text-amber-500 shrink-0" />;
            case 'ADMIN':
                return <Shield size={14} className="text-indigo-500 shrink-0" />;
            default:
                return <UserIcon size={14} className="text-zinc-400 shrink-0" />;
        }
    };

    const getRoleBadgeStyle = (role: string) => {
        switch (role) {
            case 'SUPERADMIN':
                return 'bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400';
            case 'ADMIN':
                return 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400';
            default:
                return 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400';
        }
    };

    if (authLoading || isLoading) {
        return (
            <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-zinc-500 dark:text-zinc-400 font-medium">Loading users...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex transition-colors duration-300">
            <Sidebar />

            <main className="flex-1 ml-64 min-w-0">
                <Header />

                <div className="p-4 md:p-8">
                    <div className="max-w-5xl mx-auto">
                        {/* Header with Actions */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                            <div>
                                <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">Manage Users</h1>
                                <p className="text-zinc-500 dark:text-zinc-400 mt-1">Review and manage platform members and administrators.</p>
                            </div>
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={fetchUsers}
                                    className="p-2.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                                    title="Refresh"
                                >
                                    <RefreshCw size={18} className="text-zinc-600 dark:text-zinc-400" />
                                </button>
                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => setIsCreateModalOpen(true)}
                                    className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-200 dark:shadow-indigo-900/20 transition-all"
                                >
                                    <Plus size={18} />
                                    <span>Add User</span>
                                </motion.button>
                            </div>
                        </div>

                        {/* Error Message */}
                        {error && (
                            <motion.div
                                initial={{ opacity: 0, y: -10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="mb-6 p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900 rounded-2xl flex items-center gap-3 text-red-600 dark:text-red-400"
                            >
                                <AlertCircle size={20} />
                                <span className="text-sm font-medium">{error}</span>
                                <button onClick={() => setError('')} className="ml-auto text-red-400 hover:text-red-600">×</button>
                            </motion.div>
                        )}

                        {/* Role Filter */}
                        <div className="flex mb-8">
                            <div className="bg-zinc-200/50 dark:bg-zinc-900/50 p-1.5 rounded-2xl flex relative border border-zinc-200 dark:border-zinc-800">
                                <motion.div
                                    className="absolute top-1.5 bottom-1.5 bg-white dark:bg-zinc-800 rounded-xl shadow-sm"
                                    initial={false}
                                    animate={{
                                        x: filter === 'all' ? 0 : filter === 'ADMIN' ? '100%' : '200%',
                                        width: 'calc(33.333% - 0.25rem)'
                                    }}
                                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                />
                                <button
                                    onClick={() => setFilter('all')}
                                    className={`relative z-10 px-6 py-2 text-sm font-bold transition-colors w-24 ${filter === 'all' ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-500'}`}
                                >
                                    All
                                </button>
                                <button
                                    onClick={() => setFilter('ADMIN')}
                                    className={`relative z-10 px-6 py-2 text-sm font-bold transition-colors w-24 ${filter === 'ADMIN' ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-500'}`}
                                >
                                    Admins
                                </button>
                                <button
                                    onClick={() => setFilter('USER')}
                                    className={`relative z-10 px-6 py-2 text-sm font-bold transition-colors w-24 ${filter === 'USER' ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-500'}`}
                                >
                                    Users
                                </button>
                            </div>
                        </div>

                        <div className="space-y-3">
                            {filteredUsers.map((user) => (
                                <motion.div
                                    key={user.id}
                                    layout
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    className="group bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-4 md:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all hover:shadow-lg hover:shadow-zinc-200/50 dark:hover:shadow-none"
                                >
                                    <div className="flex items-center gap-4">
                                        {/* Profile Picture Placeholder */}
                                        <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-lg border border-indigo-100 dark:border-indigo-900/30 shrink-0">
                                            {getInitials(user.name, user.email)}
                                        </div>

                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2 mb-0.5">
                                                <p className="text-base font-bold text-zinc-900 dark:text-zinc-100">{user.name}</p>
                                                {getRoleIcon(user.role)}
                                            </div>
                                            <p className="text-sm text-zinc-500 dark:text-zinc-400 truncate">{user.email}</p>
                                            <div className="flex items-center gap-2 mt-1">
                                                <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md ${getRoleBadgeStyle(user.role)}`}>
                                                    {user.role}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-end md:justify-center">
                                        {/* Don't allow deleting SUPERADMIN or self */}
                                        {user.role !== 'SUPERADMIN' && user.id !== currentUser?.userId && (
                                            <button
                                                onClick={() => handleDeleteClick(user)}
                                                className="p-3 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-2xl transition-all"
                                            >
                                                <Trash2 size={22} />
                                            </button>
                                        )}
                                    </div>
                                </motion.div>
                            ))}

                            {filteredUsers.length === 0 && !isLoading && (
                                <div className="text-center py-20 bg-white dark:bg-zinc-900 rounded-[32px] border border-dashed border-zinc-200 dark:border-zinc-800">
                                    <UserIcon size={48} className="mx-auto text-zinc-300 mb-4" />
                                    <p className="text-zinc-500">No {filter === 'all' ? 'users' : filter.toLowerCase() + 's'} found.</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </main>

            <DeleteUserModal
                isOpen={isDeleteModalOpen}
                onClose={() => setIsDeleteModalOpen(false)}
                onConfirm={confirmDelete}
                userEmail={userToDelete?.email || ''}
            />

            <CreateUserModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onUserCreated={fetchUsers}
            />
        </div>
    );
};

export default ManageUsersPage;
