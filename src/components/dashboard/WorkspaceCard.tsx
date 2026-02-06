'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { MoreVertical, Users, Code, Activity } from 'lucide-react';

interface WorkspaceCardProps {
    name: string;
    members: number;
    projects: number;
    status: 'active' | 'archived' | 'pending';
    lastActivity: string;
}

const WorkspaceCard: React.FC<WorkspaceCardProps> = ({
    name,
    members,
    projects,
    status,
    lastActivity
}) => {
    const statusColors = {
        active: 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400',
        archived: 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400',
        pending: 'bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400',
    };

    return (
        <motion.div
            whileHover={{ y: -5, transition: { duration: 0.2 } }}
            className="bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-sm hover:shadow-xl hover:border-indigo-200 dark:hover:border-indigo-900 transition-all duration-300 group"
        >
            <div className="flex justify-between items-start mb-6">
                <div className="w-12 h-12 bg-indigo-50 dark:bg-indigo-900/20 rounded-xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-colors duration-300">
                    <Code size={24} />
                </div>
                <button className="p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-900 text-zinc-400">
                    <MoreVertical size={20} />
                </button>
            </div>

            <div className="mb-6">
                <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-100 mb-1 group-hover:text-indigo-600 transition-colors">{name}</h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center">
                    <Activity size={12} className="mr-1" />
                    Last active {lastActivity}
                </p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="flex items-center space-x-2 text-zinc-600 dark:text-zinc-400">
                    <Users size={16} />
                    <span className="text-sm font-medium">{members} members</span>
                </div>
                <div className="flex items-center space-x-2 text-zinc-600 dark:text-zinc-400 text-right justify-end">
                    <Code size={16} />
                    <span className="text-sm font-medium">{projects} projects</span>
                </div>
            </div>

            <div className="flex justify-between items-center bg-zinc-50 dark:bg-zinc-900/50 rounded-xl p-3">
                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${statusColors[status]}`}>
                    {status}
                </span>
                <button className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                    View Details
                </button>
            </div>
        </motion.div>
    );
};

export default WorkspaceCard;
