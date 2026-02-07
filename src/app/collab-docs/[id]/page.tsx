/**
 * Collaborative Document Editor Page
 *
 * Creates ONE socket that joins the collab room and is shared with
 * the editor, chat sidebar and comments sidebar.
 */
'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { io, Socket } from 'socket.io-client';
import * as collabDocs from '@/lib/collaborativeDocuments';
import CollaborativeEditor from '@/components/collaborative/CollaborativeEditor';
import ChatSidebar from '@/components/collaborative/ChatSidebar';
import CommentsSidebar from '@/components/collaborative/CommentsSidebar';
import ParticipantsList from '@/components/collaborative/ParticipantsList';
import InviteModal from '@/components/collaborative/InviteModal';

import '../editor.css';

export default function CollaborativeDocumentPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const documentId = params.id as string;

  const [document, setDocument] = useState<collabDocs.CollaborativeDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showChat, setShowChat] = useState(true);
  const [showComments, setShowComments] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  const socketRef = useRef<Socket | null>(null);

  // ── Load document metadata via HTTP ─────────────────────────────────
  useEffect(() => {
    // Wait for authentication to complete
    if (authLoading) {
      console.log('[collab page] Waiting for auth to complete...');
      return;
    }
    
    // Only redirect if auth is done and still no user
    if (!user) {
      console.log('[collab page] No user after auth load, redirecting to login');
      router.push('/login');
      return;
    }
    
    loadDocument();
  }, [documentId, user, authLoading, router]);

  // ── Single socket: connect + join collab room ───────────────────────
  useEffect(() => {
    // Wait for auth to complete
    if (authLoading) {
      console.log('[collab page] Waiting for auth to complete before socket setup...');
      return;
    }
    
    // Wait for user to be loaded
    if (!user) {
      console.log('[collab page] No user, skipping socket setup');
      return;
    }

    const token = localStorage.getItem('accessToken');
    if (!token || !documentId) {
      console.error('[collab page] ❌ Missing token or documentId');
      console.error('[collab page] Token exists:', !!token);
      console.error('[collab page] Document ID:', documentId);
      return;
    }

    // Socket.IO connects to the base URL, NOT the /api path
    const apiUrlWithPath = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';
    const apiUrl = apiUrlWithPath.replace(/\/api\/?$/, ''); // Remove /api suffix
    
    console.log('[collab page] ========== SOCKET SETUP ==========');
    console.log('[collab page] User ID:', user.id);
    console.log('[collab page] User Email:', user.email);
    console.log('[collab page] Original API URL:', apiUrlWithPath);
    console.log('[collab page] Socket URL (no /api):', apiUrl);
    console.log('[collab page] Document ID:', documentId);
    console.log('[collab page] Token (first 20 chars):', token.substring(0, 20) + '...');

    const s = io(apiUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    let connectionTimeout = setTimeout(() => {
      if (!s.connected) {
        console.error('[collab page] ⏱️ Socket connection timeout after 5 seconds');
        console.error('[collab page] Is server running on', apiUrl, '?');
      }
    }, 5000);

    s.on('connect', () => {
      clearTimeout(connectionTimeout);
      console.log('[collab page] ✅ Socket CONNECTED! Socket ID:', s.id);
      console.log('[collab page] Joining room:', documentId);
      s.emit('collab:join', { documentId });
    });

    s.on('connect_error', (error) => {
      console.error('[collab page] ❌ Connection error:', error.message);
      console.error('[collab page] Error type:', error.name);
      console.error('[collab page] Full error:', error);
      console.error('[collab page] Check if server is running and accessible at:', apiUrl);
    });

    s.on('disconnect', (reason) => {
      console.warn('[collab page] ⚠️ Socket disconnected:', reason);
      if (reason === 'io server disconnect') {
        console.warn('[collab page] Server forcibly disconnected. Reconnecting...');
        s.connect();
      }
    });

    s.on('collab:joined', (data: any) => {
      console.log('[collab page] ✅ Joined room successfully, role:', data?.role);
    });

    s.on('collab:error', (data: any) => {
      console.error('[collab page] ❌ Collab error:', data?.message);
    });

    socketRef.current = s;
    setSocket(s);

    return () => {
      clearTimeout(connectionTimeout);
      console.log('[collab page] Cleaning up socket connection');
      if (s.connected) {
        s.emit('collab:leave', { documentId });
      }
      s.disconnect();
      socketRef.current = null;
      setSocket(null);
    };
  }, [documentId, user, authLoading]);

  const loadDocument = async () => {
    try {
      setLoading(true);
      const doc = await collabDocs.getDocument(documentId);
      setDocument(doc);
    } catch (error) {
      console.error('Failed to load document:', error);
      alert('Failed to load document. You may not have access.');
      router.push('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleTitleChange = async (newTitle: string) => {
    if (!newTitle.trim() || !document) return;

    try {
      await collabDocs.updateDocument(documentId, { title: newTitle.trim() });
      setDocument({ ...document, title: newTitle.trim() });

      // Also broadcast via socket so other users see the new title
      if (socket) {
        socket.emit('collab:update-title', {
          documentId,
          title: newTitle.trim(),
        });
      }
    } catch (error) {
      console.error('Failed to update title:', error);
    }
  };

  // Show loading while auth is initializing
  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Authenticating...</p>
        </div>
      </div>
    );
  }

  // Redirect if no user after auth is complete
  if (!user) {
    return null;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading document...</p>
        </div>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <p className="text-gray-600">Document not found</p>
          <button
            onClick={() => router.push('/dashboard')}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const isOwner = document.ownerId === user.id;
  const userRole = isOwner
    ? 'OWNER'
    : document.participants.find(p => p.userId === user.id)?.role || 'VIEWER';

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Connection Status Banner */}
      {!socket?.connected && (
        <div className="bg-red-600 text-white px-6 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span className="font-medium">Disconnected from server</span>
            <span className="text-sm opacity-90">Changes won't be saved. Check if server is running.</span>
          </div>
          <button
            onClick={() => {
              console.log('[reconnect] Manual reconnect triggered');
              if (socket) {
                socket.connect();
              }
            }}
            className="px-4 py-1 bg-white text-red-600 rounded hover:bg-red-50 transition text-sm font-medium"
          >
            Reconnect
          </button>
        </div>
      )}
      
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4 flex-1">
          <button
            onClick={() => router.back()}
            className="text-gray-600 hover:text-gray-900 transition"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <input
            type="text"
            value={document.title}
            onChange={(e) => handleTitleChange(e.target.value)}
            disabled={userRole === 'VIEWER'}
            className="text-xl font-semibold text-gray-900 bg-transparent border-none focus:outline-none focus:ring-2 focus:ring-blue-500 rounded px-2 disabled:cursor-not-allowed"
          />
          <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-600 rounded">
            {userRole}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowParticipants(!showParticipants)}
            className="flex items-center gap-1 px-3 py-1.5 text-sm bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-lg transition"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
            Participants
          </button>
          
          {(isOwner || userRole === 'EDITOR') && (
            <button
              onClick={() => setShowInviteModal(true)}
              className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Invite
            </button>
          )}

          <button
            onClick={() => setShowComments(!showComments)}
            className={`px-3 py-1.5 text-sm rounded-lg transition flex items-center gap-1 ${
              showComments
                ? 'bg-blue-100 text-blue-700'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z"
              />
            </svg>
            Comments
          </button>

          <button
            onClick={() => setShowChat(!showChat)}
            className={`px-3 py-1.5 text-sm rounded-lg transition flex items-center gap-1 ${
              showChat
                ? 'bg-blue-100 text-blue-700'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
              />
            </svg>
            Chat
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Editor */}
        <div className="flex-1 overflow-auto">
          <CollaborativeEditor
            documentId={documentId}
            initialContent={document.content}
            userRole={userRole}
            userId={user.id}
            userName={user.name}
            userEmail={user.email}
            socket={socket}
          />
        </div>

        {/* Participants Panel */}
        {showParticipants && (
          <div className="w-80 bg-white border-l border-gray-200 overflow-y-auto p-4">
            <ParticipantsList
              documentId={documentId}
              currentUserId={user.id}
              userRole={userRole}
              onInviteClick={() => setShowInviteModal(true)}
            />
          </div>
        )}

        {/* Comments Sidebar */}
        {showComments && (
          <CommentsSidebar
            documentId={documentId}
            socket={socket}
            currentUserId={user.id}
            isOpen={showComments}
            onClose={() => setShowComments(false)}
          />
        )}

        {/* Chat Sidebar */}
        {showChat && (
          <ChatSidebar
            documentId={documentId}
            socket={socket}
            currentUserId={user.id}
            isOpen={showChat}
            onClose={() => setShowChat(false)}
          />
        )}
      </div>

      {/* Invite Modal */}
      {showInviteModal && (
        <InviteModal
          documentId={documentId}
          spaceId={document.spaceId}
          isOpen={showInviteModal}
          onClose={() => setShowInviteModal(false)}
          onInvited={loadDocument}
        />
      )}
    </div>
  );
}