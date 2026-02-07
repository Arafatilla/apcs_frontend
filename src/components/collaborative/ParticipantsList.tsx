/**
 * Participants List Component
 */
'use client';

import { useEffect, useState } from 'react';

interface Participant {
  id: string;
  documentId: string;
  userId: string;
  role: 'OWNER' | 'EDITOR' | 'VIEWER';
  invitedAt: string;
  joinedAt: string | null;
  lastActiveAt: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  };
}

interface ParticipantsListProps {
  documentId: string;
  currentUserId: string;
  userRole: 'OWNER' | 'EDITOR' | 'VIEWER';
  onInviteClick: () => void;
}

export default function ParticipantsList({
  documentId,
  currentUserId,
  userRole,
  onInviteClick
}: ParticipantsListProps) {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchParticipants();
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchParticipants, 30000);
    return () => clearInterval(interval);
  }, [documentId]);

  const fetchParticipants = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/collab-docs/${documentId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.ok) {
        const json = await response.json();
        const doc = json.data || json;
        // Build participants list from document data: owner + participants
        const allParticipants: Participant[] = [];
        
        // Add owner as first participant
        if (doc.owner) {
          allParticipants.push({
            id: 'owner',
            documentId: doc.id,
            userId: doc.ownerId,
            role: 'OWNER',
            invitedAt: doc.createdAt,
            joinedAt: doc.createdAt,
            lastActiveAt: doc.lastEditedAt,
            user: doc.owner
          });
        }
        
        // Add participants
        if (doc.participants && Array.isArray(doc.participants)) {
          for (const p of doc.participants) {
            allParticipants.push({
              id: p.id,
              documentId: doc.id,
              userId: p.userId || p.user?.id,
              role: p.role,
              invitedAt: p.invitedAt,
              joinedAt: p.joinedAt,
              lastActiveAt: p.lastActiveAt,
              user: p.user
            });
          }
        }
        
        setParticipants(allParticipants);
      }
    } catch (error) {
      console.error('Failed to fetch participants:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveParticipant = async (participantUserId: string) => {
    if (!confirm('Remove this participant?')) return;

    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/collab-docs/${documentId}/participants/${participantUserId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.ok) {
        setParticipants((prev) => prev.filter((p) => p.userId !== participantUserId));
      }
    } catch (error) {
      console.error('Failed to remove participant:', error);
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'OWNER':
        return 'bg-purple-100 text-purple-700';
      case 'EDITOR':
        return 'bg-blue-100 text-blue-700';
      case 'VIEWER':
        return 'bg-gray-100 text-gray-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const getAvatarColor = (userId: string) => {
    const colors = [
      'bg-red-500', 'bg-blue-500', 'bg-green-500', 'bg-yellow-500',
      'bg-purple-500', 'bg-pink-500', 'bg-indigo-500', 'bg-teal-500'
    ];
    const hash = userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };

  const isRecentlyActive = (lastActiveAt: string | null) => {
    if (!lastActiveAt) return false;
    const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
    return new Date(lastActiveAt).getTime() > fiveMinutesAgo;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-4">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">
          Participants ({participants.length})
        </h3>
        {(userRole === 'OWNER' || userRole === 'EDITOR') && (
          <button
            onClick={onInviteClick}
            className="text-sm text-blue-600 hover:text-blue-700 font-medium transition"
          >
            + Invite
          </button>
        )}
      </div>

      {/* Participants List */}
      <div className="space-y-2">
        {participants.map((participant) => (
          <div
            key={participant.id}
            className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition"
          >
            {/* Avatar */}
            <div className="relative">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold ${getAvatarColor(
                  participant.userId
                )}`}
              >
                {getInitials(participant.user.name)}
              </div>
              {isRecentlyActive(participant.lastActiveAt) && (
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {participant.user.name}
                  {participant.userId === currentUserId && (
                    <span className="text-gray-500 ml-1">(You)</span>
                  )}
                </p>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${getRoleBadgeColor(
                    participant.role
                  )}`}
                >
                  {participant.role}
                </span>
              </div>
              <p className="text-xs text-gray-500 truncate">
                {participant.user.email}
              </p>
            </div>

            {/* Remove Button (only for owners, and not for themselves) */}
            {userRole === 'OWNER' &&
              participant.userId !== currentUserId &&
              participant.role !== 'OWNER' && (
                <button
                  onClick={() => handleRemoveParticipant(participant.userId)}
                  className="text-gray-400 hover:text-red-600 transition"
                  title="Remove participant"
                >
                  <svg
                    className="w-5 h-5"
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
              )}
          </div>
        ))}
      </div>
    </div>
  );
}
