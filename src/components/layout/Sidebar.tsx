'use client';

import React, { useState } from 'react';
import {
    UserPlus,
    PlusCircle,
    LayoutGrid,
    Users,
    LogOut,
    Crown,
    Shield,
    User,
    MessageSquare
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import CreateUserModal from '../modals/CreateUserModal';
import CreateWorkspaceModal from '../modals/CreateWorkspaceModal';
import { useAuth } from '@/context/AuthContext';

const Sidebar = () => {
    const router = useRouter();
    const { user, logout, isAuthenticated, isSuperAdmin } = useAuth();
    const [isCreateUserModalOpen, setIsCreateUserModalOpen] = useState(false);
    const [isCreateWorkspaceModalOpen, setIsCreateWorkspaceModalOpen] = useState(false);

    const handleLogout = async () => {
        await logout();
        // Non-SuperAdmin users go to login page
        if (!isSuperAdmin) {
            router.push('/login');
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
                return <Crown size={12} className="text-amber-500" />;
            case 'ADMIN':
                return <Shield size={12} className="text-indigo-500" />;
            default:
                return <User size={12} className="text-zinc-400" />;
        }
    };

    const getRoleLabel = (role: string) => {
        switch (role) {
            case 'SUPERADMIN':
                return 'Super Admin';
            case 'ADMIN':
                return 'Admin';
            default:
                return 'User';
        }
    };

    const menuItems = [
        {
            icon: <UserPlus size={20} />,
            label: 'Create User',
            action: () => setIsCreateUserModalOpen(true),
            roles: ['SUPERADMIN'] // Only SUPERADMIN can create users
        },
        {
            icon: <PlusCircle size={20} />,
            label: 'Create Workspace',
            action: () => setIsCreateWorkspaceModalOpen(true),
            roles: ['SUPERADMIN', 'ADMIN'] // SUPERADMIN and ADMIN can create workspaces
        },
        {
            icon: <LayoutGrid size={20} />,
            label: 'Manage created Workspaces',
            action: () => router.push('/manage-workspaces'),
            roles: ['SUPERADMIN', 'ADMIN'] // SUPERADMIN and ADMIN can manage
        },
        {
            icon: <Users size={20} />,
            label: 'Manage users',
            action: () => router.push('/manage-users'),
            roles: ['SUPERADMIN', 'ADMIN'] // SUPERADMIN and ADMIN can manage users
        },
        {
            icon: <MessageSquare size={20} />,
            label: 'Chat Room',
            action: () => router.push('/chatroom'),
            roles: ['SUPERADMIN', 'ADMIN', 'USER'] // All roles can access chat
        },
    ];

    // Filter menu items based on user role
    const visibleMenuItems = menuItems.filter(item => 
        !item.roles || item.roles.includes(user?.role || 'USER')
    );

    return (
        <>
            <aside className="fixed left-0 top-0 h-screen w-64 bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 flex flex-col p-6 z-50">
                {/* Profile Header */}
                <div
                    className="flex items-center mb-10 cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => router.push('/dashboard')}
                >
                    <div className="w-12 h-12 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-xl shadow-lg ring-4 ring-indigo-100 dark:ring-indigo-900/30">
                        {user ? getInitials(user.name, user.email) : 'U'}
                    </div>
                    <div className="ml-3">
                        <div className="flex items-center gap-1.5">
                            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                {user?.name || 'Guest'}
                            </p>
                            {user && getRoleIcon(user.role)}
                        </div>
                        <p className="text-xs text-zinc-500 dark:text-zinc-400">
                            {user ? getRoleLabel(user.role) : 'Not logged in'}
                        </p>
                    </div>
                </div>

                {/* Navigation Groups */}
                <nav className="flex-1 space-y-2">
                    {visibleMenuItems.map((item, index) => (
                        <motion.button
                            key={index}
                            onClick={item.action}
                            whileHover={{ x: 5 }}
                            whileTap={{ scale: 0.98 }}
                            className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors duration-200 group text-left"
                        >
                            <span className="text-zinc-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                {item.icon}
                            </span>
                            <span className="text-sm font-medium group-hover:text-zinc-900 dark:group-hover:text-zinc-100 transition-colors">
                                {item.label}
                            </span>
                        </motion.button>
                    ))}
                </nav>

                {/* Footer Actions */}
                <div className="mt-auto pt-6 border-t border-zinc-100 dark:border-zinc-900 space-y-3">
                    {/* SuperAdmin is always logged in - just show status */}
                    {isSuperAdmin ? (
                        <div className="text-center py-2">
                            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-indigo-50 dark:bg-indigo-900/20 rounded-full">
                                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                                    SuperAdmin Active
                                </p>
                            </div>
                        </div>
                    ) : isAuthenticated ? (
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={handleLogout}
                            className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 rounded-xl font-medium shadow-md transition-all duration-200"
                        >
                            <LogOut size={18} />
                            <span className="text-sm">Sign out</span>
                        </motion.button>
                    ) : (
                        <motion.button
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => router.push('/login')}
                            className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium shadow-md transition-all duration-200"
                        >
                            <span className="text-sm">Sign in</span>
                        </motion.button>
                    )}
                </div>
            </aside>

            <CreateUserModal
                isOpen={isCreateUserModalOpen}
                onClose={() => setIsCreateUserModalOpen(false)}
            />

            <CreateWorkspaceModal
                isOpen={isCreateWorkspaceModalOpen}
                onClose={() => setIsCreateWorkspaceModalOpen(false)}
            />
        </>
    );
};

export default Sidebar;
