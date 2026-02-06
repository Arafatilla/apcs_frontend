'use client';

import React, { useState } from 'react';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import { motion } from 'framer-motion';
import { Trash2, Mail, Shield, User as UserIcon } from 'lucide-react';
import DeleteUserModal from '@/components/modals/DeleteUserModal';

const initialUsers = [
    { id: 1, email: 'blackarafat@gmail.com', role: 'admin', initial: 'BA' },
    { id: 2, email: 'arafatilla1234@gmail.com', role: 'user', initial: 'A' },
    { id: 3, email: 'dev1@microhack.com', role: 'user', initial: 'D1' },
    { id: 4, email: 'master@microhack.com', role: 'admin', initial: 'M' },
];

const ManageUsersPage = () => {
    const [users, setUsers] = useState(initialUsers);
    const [filter, setFilter] = useState<'all' | 'admin' | 'user'>('all');
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [userToDelete, setUserToDelete] = useState<{ id: number; email: string } | null>(null);

    const filteredUsers = users.filter(user =>
        filter === 'all' ? true : user.role === filter
    );

    const handleDeleteClick = (user: { id: number; email: string }) => {
        setUserToDelete(user);
        setIsDeleteModalOpen(true);
    };

    const confirmDelete = () => {
        if (userToDelete) {
            setUsers(users.filter(u => u.id !== userToDelete.id));
            setIsDeleteModalOpen(false);
            setUserToDelete(null);
        }
    };

    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex transition-colors duration-300">
            <Sidebar />

            <main className="flex-1 ml-64 min-w-0">
                <Header />

                <div className="p-4 md:p-8">
                    <div className="max-w-5xl mx-auto">
                        {/* Role Filter */}
                        <div className="flex mb-8">
                            <div className="bg-zinc-200/50 dark:bg-zinc-900/50 p-1.5 rounded-2xl flex relative border border-zinc-200 dark:border-zinc-800">
                                <motion.div
                                    className="absolute top-1.5 bottom-1.5 bg-white dark:bg-zinc-800 rounded-xl shadow-sm"
                                    initial={false}
                                    animate={{
                                        x: filter === 'all' ? 0 : filter === 'admin' ? '100%' : '200%',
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
                                    onClick={() => setFilter('admin')}
                                    className={`relative z-10 px-6 py-2 text-sm font-bold transition-colors w-24 ${filter === 'admin' ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-500'}`}
                                >
                                    Admins
                                </button>
                                <button
                                    onClick={() => setFilter('user')}
                                    className={`relative z-10 px-6 py-2 text-sm font-bold transition-colors w-24 ${filter === 'user' ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-500'}`}
                                >
                                    Users
                                </button>
                            </div>
                        </div>

                        <div className="mb-10">
                            <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">Manage Users</h1>
                            <p className="text-zinc-500 dark:text-zinc-400 mt-1">Review and manage platform members and administrators.</p>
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
                                            {user.initial}
                                        </div>

                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2 mb-0.5">
                                                <p className="text-base font-bold text-zinc-900 dark:text-zinc-100 truncate">{user.email}</p>
                                                {user.role === 'admin' ? (
                                                    <Shield size={14} className="text-indigo-500 shrink-0" />
                                                ) : (
                                                    <UserIcon size={14} className="text-zinc-400 shrink-0" />
                                                )}
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-md ${user.role === 'admin'
                                                    ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-400'
                                                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                                                    }`}>
                                                    {user.role}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-end md:justify-center">
                                        <button
                                            onClick={() => handleDeleteClick(user)}
                                            className="p-3 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-2xl transition-all"
                                        >
                                            <Trash2 size={22} />
                                        </button>
                                    </div>
                                </motion.div>
                            ))}

                            {filteredUsers.length === 0 && (
                                <div className="text-center py-20 bg-white dark:bg-zinc-900 rounded-[32px] border border-dashed border-zinc-200 dark:border-zinc-800">
                                    <UserIcon size={48} className="mx-auto text-zinc-300 mb-4" />
                                    <p className="text-zinc-500">No {filter === 'all' ? '' : filter + 's'} found.</p>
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
        </div>
    );
};

export default ManageUsersPage;
