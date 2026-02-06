'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Plus, Users, Trash2, Briefcase, Layout, Layers, UserCircle } from 'lucide-react';

interface CreateWorkspaceModalProps {
    isOpen: boolean;
    onClose: () => void;
}

type Methodology = 'kanban' | 'sprint';

const CreateWorkspaceModal: React.FC<CreateWorkspaceModalProps> = ({ isOpen, onClose }) => {
    const [name, setName] = useState('');
    const [methodology, setMethodology] = useState<Methodology>('kanban');
    const [productOwner, setProductOwner] = useState('');
    const [scrumMaster, setScrumMaster] = useState('');
    const [members, setMembers] = useState<string[]>(['']);

    const handleAddMember = () => {
        setMembers([...members, '']);
    };

    const handleRemoveMember = (index: number) => {
        if (members.length > 1) {
            const newMembers = [...members];
            newMembers.splice(index, 1);
            setMembers(newMembers);
        }
    };

    const handleMemberChange = (index: number, value: string) => {
        const newMembers = [...members];
        newMembers[index] = value;
        setMembers(newMembers);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const data = {
            name,
            methodology,
            roles: methodology === 'sprint' ? {
                productOwner,
                scrumMaster,
                developers: members
            } : {
                members: members
            }
        };
        console.log('Creating Workspace:', data);
        onClose();
        // Reset form
        setName('');
        setMethodology('kanban');
        setProductOwner('');
        setScrumMaster('');
        setMembers(['']);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 bg-zinc-950/60 backdrop-blur-sm z-[60]"
                    />

                    {/* Modal Container */}
                    <div className="fixed inset-0 flex items-center justify-center z-[70] p-4 pointer-events-none">
                        <motion.div
                            initial={{ scale: 0.9, opacity: 0, y: 20 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            className="bg-white dark:bg-zinc-900 w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col rounded-[32px] shadow-2xl pointer-events-auto border border-zinc-200 dark:border-zinc-800"
                        >
                            {/* Header */}
                            <div className="relative p-8 pb-4">
                                <button
                                    onClick={onClose}
                                    className="absolute right-6 top-6 p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 transition-colors"
                                >
                                    <X size={20} />
                                </button>
                                <div className="flex items-center space-x-4 mb-2">
                                    <div className="w-14 h-14 bg-indigo-100 dark:bg-indigo-900/30 rounded-2xl flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold shadow-sm shadow-indigo-100 dark:shadow-none">
                                        <Briefcase size={28} />
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 tracking-tight">WorkSpace Creation</h2>
                                        <p className="text-zinc-500 dark:text-zinc-400 text-sm">Configure your new collaborative environment</p>
                                    </div>
                                </div>
                            </div>

                            {/* Form */}
                            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 pt-4 space-y-8">
                                {/* Workspace Name */}
                                <div className="space-y-2">
                                    <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 ml-1">Work Space Name</label>
                                    <div className="relative">
                                        <Layout className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                                        <input
                                            type="text"
                                            required
                                            placeholder="Enter workspace name..."
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-zinc-900 dark:text-zinc-100"
                                        />
                                    </div>
                                </div>

                                {/* Methodology Toggle */}
                                <div className="space-y-3">
                                    <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 ml-1">Methodology</label>
                                    <div className="bg-zinc-100 dark:bg-zinc-950 p-1.5 rounded-2xl flex relative border border-zinc-200 dark:border-zinc-800">
                                        <motion.div
                                            className="absolute top-1.5 bottom-1.5 w-[calc(50%-0.375rem)] bg-white dark:bg-zinc-800 rounded-xl shadow-sm"
                                            animate={{ x: methodology === 'kanban' ? 0 : '100%' }}
                                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setMethodology('kanban')}
                                            className={`relative z-10 flex-1 py-2 text-sm font-bold transition-colors ${methodology === 'kanban' ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-500'}`}
                                        >
                                            Kanban
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setMethodology('sprint')}
                                            className={`relative z-10 flex-1 py-2 text-sm font-bold transition-colors ${methodology === 'sprint' ? 'text-indigo-600 dark:text-indigo-400' : 'text-zinc-500'}`}
                                        >
                                            Kanban / Sprint
                                        </button>
                                    </div>
                                </div>

                                {/* Dynamic Roles */}
                                <div className="space-y-6">
                                    {methodology === 'sprint' && (
                                        <>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="space-y-2">
                                                    <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 ml-1">Product Owner</label>
                                                    <div className="relative">
                                                        <UserCircle className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                                                        <input
                                                            type="text"
                                                            required
                                                            placeholder="Name or Email"
                                                            value={productOwner}
                                                            onChange={(e) => setProductOwner(e.target.value)}
                                                            className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-zinc-900 dark:text-zinc-100"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="space-y-2">
                                                    <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 ml-1">Scrum Master</label>
                                                    <div className="relative">
                                                        <UserCircle className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                                                        <input
                                                            type="text"
                                                            required
                                                            placeholder="Name or Email"
                                                            value={scrumMaster}
                                                            onChange={(e) => setScrumMaster(e.target.value)}
                                                            className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-zinc-900 dark:text-zinc-100"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="space-y-4">
                                                <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 ml-1">Developers</label>
                                                <div className="space-y-3">
                                                    {members.map((member, index) => (
                                                        <motion.div
                                                            key={index}
                                                            initial={{ opacity: 0, x: -10 }}
                                                            animate={{ opacity: 1, x: 0 }}
                                                            className="flex gap-2"
                                                        >
                                                            <div className="relative flex-1">
                                                                <Users className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                                                                <input
                                                                    type="text"
                                                                    required
                                                                    placeholder={`Developer ${index + 1}`}
                                                                    value={member}
                                                                    onChange={(e) => handleMemberChange(index, e.target.value)}
                                                                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-zinc-900 dark:text-zinc-100"
                                                                />
                                                            </div>
                                                            {members.length > 1 && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRemoveMember(index)}
                                                                    className="p-3.5 rounded-2xl text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all border border-transparent"
                                                                >
                                                                    <Trash2 size={20} />
                                                                </button>
                                                            )}
                                                        </motion.div>
                                                    ))}
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={handleAddMember}
                                                    className="flex items-center space-x-2 text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 ml-1 transition-colors group"
                                                >
                                                    <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center group-hover:bg-indigo-100 transition-colors">
                                                        <Plus size={16} />
                                                    </div>
                                                    <span>Add Developer</span>
                                                </button>
                                            </div>
                                        </>
                                    )}

                                    {methodology === 'kanban' && (
                                        <div className="space-y-4">
                                            <label className="text-sm font-semibold text-zinc-700 dark:text-zinc-300 ml-1">Members</label>
                                            <div className="space-y-3">
                                                {members.map((member, index) => (
                                                    <motion.div
                                                        key={index}
                                                        initial={{ opacity: 0, x: -10 }}
                                                        animate={{ opacity: 1, x: 0 }}
                                                        className="flex gap-2"
                                                    >
                                                        <div className="relative flex-1">
                                                            <Users className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
                                                            <input
                                                                type="text"
                                                                required
                                                                placeholder={`Member ${index + 1}`}
                                                                value={member}
                                                                onChange={(e) => handleMemberChange(index, e.target.value)}
                                                                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl py-3.5 pl-12 pr-4 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none text-zinc-900 dark:text-zinc-100"
                                                            />
                                                        </div>
                                                        {members.length > 1 && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRemoveMember(index)}
                                                                className="p-3.5 rounded-2xl text-zinc-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-all border border-transparent"
                                                            >
                                                                <Trash2 size={20} />
                                                            </button>
                                                        )}
                                                    </motion.div>
                                                ))}
                                            </div>
                                            <button
                                                type="button"
                                                onClick={handleAddMember}
                                                className="flex items-center space-x-2 text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 ml-1 transition-colors group"
                                            >
                                                <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center group-hover:bg-indigo-100 transition-colors">
                                                    <Plus size={16} />
                                                </div>
                                                <span>Add Member</span>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </form>

                            {/* Footer Actions */}
                            <div className="p-8 bg-zinc-50 dark:bg-zinc-900/50 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-end space-x-3">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="px-6 py-3.5 rounded-2xl text-sm font-bold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                                >
                                    Cancel
                                </button>
                                <motion.button
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={handleSubmit}
                                    className="px-10 py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl text-sm font-bold shadow-lg shadow-indigo-200 dark:shadow-indigo-900/30 transition-all"
                                >
                                    Confirm
                                </motion.button>
                            </div>
                        </motion.div>
                    </div>
                </>
            )}
        </AnimatePresence>
    );
};

export default CreateWorkspaceModal;
