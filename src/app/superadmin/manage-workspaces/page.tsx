'use client';

import React from 'react';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import { motion } from 'framer-motion';
import { Edit2, Trash2, Mail, User, Briefcase } from 'lucide-react';

const workspaces = [
    {
        id: 1,
        name: 'MicroHack Core',
        methodology: 'sprint',
        members: [
            { email: 'blackarafat@gmail.com', role: 'Product Owner' },
            { email: 'arafatilla1234@gmail.com', role: 'Scrum Master' },
            { email: 'dev1@microhack.com', role: 'Developer' },
            { email: 'dev2@microhack.com', role: 'Developer' },
        ]
    },
    {
        id: 2,
        name: 'Research Lab',
        methodology: 'kanban',
        members: [
            { email: 'lead@research.com', role: 'Member' },
            { email: 'analyst@research.com', role: 'Member' },
        ]
    },
    {
        id: 3,
        name: 'Design Assets',
        methodology: 'kanban',
        members: [
            { email: 'designer@pixel.com', role: 'Member' },
        ]
    }
];

const WorkspaceListItem = ({ workspace }: { workspace: typeof workspaces[0] }) => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="group relative bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-[32px] p-8 transition-all hover:shadow-xl hover:shadow-zinc-200/50 dark:hover:shadow-none"
        >
            {/* Header */}
            <div className="flex justify-between items-start mb-8">
                <div>
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                            <Briefcase size={20} />
                        </div>
                        <h3 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">
                            {workspace.name}
                        </h3>
                    </div>
                    <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 uppercase tracking-wider">
                        {workspace.methodology === 'sprint' ? 'Kanban / Sprint' : 'Kanban'}
                    </span>
                </div>

                <button className="flex items-center gap-2 px-4 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-100 rounded-xl transition-all font-semibold text-sm">
                    <Edit2 size={16} />
                    <span>Edit</span>
                </button>
            </div>

            {/* Members List */}
            <div className="space-y-3">
                {workspace.members.map((member, idx) => (
                    <div
                        key={idx}
                        className="flex flex-col md:flex-row md:items-center justify-between p-5 bg-zinc-50 dark:bg-zinc-950/50 border border-zinc-100 dark:border-zinc-800/50 rounded-2xl group/member transition-colors hover:border-indigo-200 dark:hover:border-indigo-900/30"
                    >
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-white dark:bg-zinc-900 flex items-center justify-center border border-zinc-200 dark:border-zinc-800 text-zinc-400 group-hover/member:text-indigo-500 transition-colors">
                                <Mail size={18} />
                            </div>
                            <div>
                                <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{member.email}</p>
                                <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">Role: {member.role}</p>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Delete Icon */}
            <div className="mt-4 flex justify-end">
                <button className="p-3 text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-2xl transition-all opacity-0 group-hover:opacity-100">
                    <Trash2 size={24} />
                </button>
            </div>
        </motion.div>
    );
};

const ManageWorkspacesPage = () => {
    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex transition-colors duration-300">
            <Sidebar />

            <main className="flex-1 ml-64 min-w-0">
                <Header />

                <div className="p-8">
                    <div className="max-w-5xl mx-auto">
                        <div className="mb-10">
                            <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">Manage Workspaces</h1>
                            <p className="text-zinc-500 dark:text-zinc-400 mt-1">View, edit, or remove existing collaborative environments.</p>
                        </div>

                        <div className="space-y-6 pb-20">
                            {workspaces.map((workspace) => (
                                <WorkspaceListItem key={workspace.id} workspace={workspace} />
                            ))}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default ManageWorkspacesPage;
