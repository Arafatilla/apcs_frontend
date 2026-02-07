/**
 * Invite Modal Component
 */
'use client';

import { useEffect, useState } from 'react';
import * as collabDocs from '@/lib/collaborativeDocuments';

interface InviteModalProps {
  documentId: string;
  spaceId: string;
  isOpen: boolean;
  onClose: () => void;
  onInvited: () => void;
}

export default function InviteModal({
  documentId,
  spaceId,
  isOpen,
  onClose,
  onInvited
}: InviteModalProps) {
  const [users, setUsers] = useState<collabDocs.InvitableUser[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedRole, setSelectedRole] = useState<'EDITOR' | 'VIEWER'>('EDITOR');
  const [loading, setLoading] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchInvitableUsers();
    }
  }, [isOpen, documentId]);

  const fetchInvitableUsers = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log('[InviteModal] Fetching invitable users for document:', documentId);
      const users = await collabDocs.getInvitableUsers(documentId);
      console.log('[InviteModal] Fetched users:', users);
      setUsers(users);
      if (users.length === 0) {
        console.log('[InviteModal] No invitable users found - all workspace members may already be participants');
      }
    } catch (error) {
      console.error('[InviteModal] Failed to fetch invitable users:', error);
      setError(error instanceof Error ? error.message : 'Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async () => {
    if (!selectedUserId) return;

    setInviting(true);
    setError(null);
    try {
      console.log('[InviteModal] Inviting user:', selectedUserId, 'with role:', selectedRole);
      await collabDocs.inviteParticipant(documentId, selectedUserId, selectedRole);
      console.log('[InviteModal] User invited successfully');
      onInvited();
      onClose();
      setSelectedUserId('');
      setSearchQuery('');
    } catch (error) {
      console.error('[InviteModal] Failed to invite user:', error);
      const message = error instanceof Error ? error.message : 'Failed to invite user';
      setError(message);
      alert(message);
    } finally {
      setInviting(false);
    }
  };

  const filteredUsers = users.filter(
    (user) =>
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            Invite to Document
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-4 space-y-4">
          {/* Debug Info (can be removed later) */}
          {process.env.NODE_ENV === 'development' && (
            <div className="bg-gray-50 border border-gray-200 rounded p-2 text-xs">
              <div className="font-mono">
                <div>Document ID: {documentId}</div>
                <div>Space ID: {spaceId}</div>
                <div>Users loaded: {users.length}</div>
                <div>Loading: {loading ? 'Yes' : 'No'}</div>
              </div>
            </div>
          )}
          
          {/* Error Display */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
              <svg className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div className="flex-1">
                <p className="text-sm text-red-800 font-medium">Error</p>
                <p className="text-sm text-red-700">{error}</p>
              </div>
              <button
                onClick={() => setError(null)}
                className="text-red-600 hover:text-red-800"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          )}
          
          {/* Search */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search Users
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* User Selection */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-medium text-gray-700">
                Select User
              </label>
              {!loading && users.length === 0 && !error && (
                <button
                  onClick={fetchInvitableUsers}
                  className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                >
                  🔄 Retry
                </button>
              )}
            </div>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <svg
                  className="w-12 h-12 mx-auto mb-3 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                  />
                </svg>
                {searchQuery ? (
                  <p className="text-sm">No users match your search</p>
                ) : users.length === 0 ? (
                  <div>
                    <p className="text-sm font-medium mb-1">No users available to invite</p>
                    <p className="text-xs text-gray-400 max-w-xs mx-auto">
                      All workspace members may already be participants in this document, or there are no other members in the workspace.
                    </p>
                  </div>
                ) : (
                  <p className="text-sm">No users found</p>
                )}
              </div>
            ) : (
              <div className="border border-gray-300 rounded-lg max-h-60 overflow-y-auto">
                {filteredUsers.map((user) => (
                  <label
                    key={user.id}
                    className={`flex items-center p-3 cursor-pointer hover:bg-gray-50 transition ${
                      selectedUserId === user.id ? 'bg-blue-50' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name="user"
                      value={user.id}
                      checked={selectedUserId === user.id}
                      onChange={(e) => setSelectedUserId(e.target.value)}
                      className="mr-3 w-4 h-4"
                    />
                    {user.avatarUrl ? (
                      <img
                        src={user.avatarUrl}
                        alt={user.name}
                        className="w-10 h-10 rounded-full mr-3"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center mr-3">
                        <span className="text-blue-600 font-semibold text-sm">
                          {user.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                    )}
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        {user.name}
                      </p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Role Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Role
            </label>
            <div className="flex gap-3">
              <label className="flex-1 cursor-pointer">
                <input
                  type="radio"
                  name="role"
                  value="EDITOR"
                  checked={selectedRole === 'EDITOR'}
                  onChange={(e) =>
                    setSelectedRole(e.target.value as 'EDITOR' | 'VIEWER')
                  }
                  className="sr-only"
                />
                <div
                  className={`px-4 py-3 border-2 rounded-lg text-center transition ${
                    selectedRole === 'EDITOR'
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <p className="font-medium text-gray-900">Editor</p>
                  <p className="text-xs text-gray-500 mt-1">Can edit document</p>
                </div>
              </label>

              <label className="flex-1 cursor-pointer">
                <input
                  type="radio"
                  name="role"
                  value="VIEWER"
                  checked={selectedRole === 'VIEWER'}
                  onChange={(e) =>
                    setSelectedRole(e.target.value as 'EDITOR' | 'VIEWER')
                  }
                  className="sr-only"
                />
                <div
                  className={`px-4 py-3 border-2 rounded-lg text-center transition ${
                    selectedRole === 'VIEWER'
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  <p className="font-medium text-gray-900">Viewer</p>
                  <p className="text-xs text-gray-500 mt-1">View only access</p>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition"
            disabled={inviting}
          >
            Cancel
          </button>
          <button
            onClick={handleInvite}
            disabled={!selectedUserId || inviting}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            {inviting ? 'Inviting...' : 'Invite'}
          </button>
        </div>
      </div>
    </div>
  );
}
