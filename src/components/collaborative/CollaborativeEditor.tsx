/**
 * Collaborative Editor with Tiptap + Yjs + Socket.IO
 *
 * Single shared socket (passed as prop from the page).
 * Yjs document is created synchronously so it's ready when useEditor runs.
 * Real-time sync: local edit → Yjs update → Socket.IO → server relay → remote apply.
 */
'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Collaboration from '@tiptap/extension-collaboration';
import Placeholder from '@tiptap/extension-placeholder';
import { useEffect, useState } from 'react';
import * as Y from 'yjs';
import type { Socket } from 'socket.io-client';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface CollaborativeEditorProps {
  documentId: string;
  /** Content from the HTTP API – may be null, ArrayBuffer, or JSON‑serialised Buffer */
  initialContent: unknown;
  userRole: 'OWNER' | 'EDITOR' | 'VIEWER';
  userId: string;
  userName: string;
  userEmail: string;
  /** Shared socket that already joined the collab room */
  socket: Socket | null;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Turn whatever the server sent into a Uint8Array (or null). */
function deserializeContent(content: unknown): Uint8Array | null {
  if (!content) return null;
  if (content instanceof Uint8Array) return content;
  if (content instanceof ArrayBuffer) return new Uint8Array(content);
  // JSON‑serialised Node.js Buffer: { type: 'Buffer', data: number[] }
  if (
    typeof content === 'object' &&
    content !== null &&
    (content as any).type === 'Buffer' &&
    Array.isArray((content as any).data)
  ) {
    return new Uint8Array((content as any).data);
  }
  // Plain number[]
  if (Array.isArray(content)) return new Uint8Array(content);
  return null;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function CollaborativeEditor({
  documentId,
  initialContent,
  userRole,
  userId,
  userName,
  userEmail,
  socket,
}: CollaborativeEditorProps) {
  const [connected, setConnected] = useState(false);

  const isReadOnly = userRole === 'VIEWER';

  // ── Yjs document (created synchronously so useEditor can reference it) ──
  const [ydoc] = useState(() => {
    const doc = new Y.Doc();
    const bytes = deserializeContent(initialContent);
    if (bytes && bytes.length > 0) {
      try {
        Y.applyUpdate(doc, bytes);
      } catch (e) {
        console.error('[collab] failed to apply initial content', e);
      }
    }
    return doc;
  });

  // ── Tiptap editor ──────────────────────────────────────────────────────
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        // Yjs handles undo/redo via its own history
        undoRedo: false,
      }),
      Collaboration.configure({
        document: ydoc,
      }),
      Placeholder.configure({
        placeholder: isReadOnly
          ? 'You have view-only access…'
          : 'Start typing your document…',
      }),
    ],
    editable: !isReadOnly,
    immediatelyRender: false, // avoid SSR hydration mismatch
  });

  // ── Track connection state ─────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    setConnected(socket.connected);
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, [socket]);

  // ── Yjs ↔ Socket.IO sync ──────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;

    // Receive updates from other users
    const handleSyncUpdate = (data: { update: unknown; from: string }) => {
      if (data.from === userId) return; // ignore own echo
      try {
        let raw: number[];
        if (Array.isArray(data.update)) {
          raw = data.update;
        } else if (data.update instanceof ArrayBuffer) {
          raw = Array.from(new Uint8Array(data.update));
        } else {
          return;
        }
        Y.applyUpdate(ydoc, new Uint8Array(raw), socket);
      } catch (e) {
        console.error('[collab] error applying remote update', e);
      }
    };

    // Send local updates to other users
    const handleDocUpdate = (update: Uint8Array, origin: unknown) => {
      if (origin === socket) return; // don't re‑broadcast received updates
      socket.emit('collab:sync-update', {
        documentId,
        update: Array.from(update),
      });
    };

    // When a new user joins, send them our full Yjs state so they sync up
    const handleUserJoined = () => {
      const fullState = Y.encodeStateAsUpdate(ydoc);
      socket.emit('collab:sync-update', {
        documentId,
        update: Array.from(fullState),
      });
    };

    socket.on('collab:sync-update', handleSyncUpdate);
    socket.on('collab:user-joined', handleUserJoined);
    ydoc.on('update', handleDocUpdate);

    return () => {
      socket.off('collab:sync-update', handleSyncUpdate);
      socket.off('collab:user-joined', handleUserJoined);
      ydoc.off('update', handleDocUpdate);
    };
  }, [socket, ydoc, documentId, userId]);

  // ── Cleanup Yjs doc on unmount ─────────────────────────────────────────
  useEffect(() => {
    return () => {
      ydoc.destroy();
    };
  }, [ydoc]);

  // ── Loading state ──────────────────────────────────────────────────────
  if (!editor) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Toolbar */}
      {!isReadOnly && (
        <div className="border-b border-gray-200 px-4 py-2 flex items-center gap-2 flex-wrap bg-gray-50">
          <button
            onClick={() => editor.chain().focus().toggleBold().run()}
            className={`p-2 rounded hover:bg-gray-200 transition ${
              editor.isActive('bold') ? 'bg-gray-300 text-gray-900' : 'text-gray-700'
            }`}
            title="Bold (Ctrl+B)"
          >
            <span className="font-bold text-sm">B</span>
          </button>

          <button
            onClick={() => editor.chain().focus().toggleItalic().run()}
            className={`p-2 rounded hover:bg-gray-200 transition ${
              editor.isActive('italic') ? 'bg-gray-300 text-gray-900' : 'text-gray-700'
            }`}
            title="Italic (Ctrl+I)"
          >
            <span className="italic text-sm">I</span>
          </button>

          <div className="w-px h-6 bg-gray-300 mx-1"></div>

          <button
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            className={`px-3 py-1 rounded hover:bg-gray-200 transition font-semibold ${
              editor.isActive('heading', { level: 1 }) ? 'bg-gray-300 text-gray-900' : 'text-gray-700'
            }`}
            title="Heading 1"
          >
            H1
          </button>

          <button
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            className={`px-3 py-1 rounded hover:bg-gray-200 transition font-semibold ${
              editor.isActive('heading', { level: 2 }) ? 'bg-gray-300 text-gray-900' : 'text-gray-700'
            }`}
            title="Heading 2"
          >
            H2
          </button>

          <button
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            className={`px-3 py-1 rounded hover:bg-gray-200 transition font-semibold ${
              editor.isActive('heading', { level: 3 }) ? 'bg-gray-300 text-gray-900' : 'text-gray-700'
            }`}
            title="Heading 3"
          >
            H3
          </button>

          <div className="w-px h-6 bg-gray-300 mx-1"></div>

          <button
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            className={`p-2 rounded hover:bg-gray-200 transition ${
              editor.isActive('bulletList') ? 'bg-gray-300 text-gray-900' : 'text-gray-700'
            }`}
            title="Bullet List"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <button
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            className={`p-2 rounded hover:bg-gray-200 transition ${
              editor.isActive('orderedList') ? 'bg-gray-300 text-gray-900' : 'text-gray-700'
            }`}
            title="Numbered List"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>

          <button
            onClick={() => editor.chain().focus().toggleCodeBlock().run()}
            className={`p-2 rounded hover:bg-gray-200 transition ${
              editor.isActive('codeBlock') ? 'bg-gray-300 text-gray-900' : 'text-gray-700'
            }`}
            title="Code Block"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
          </button>

          <div className="flex-1"></div>

          {/* Connection Status */}
          <div className="flex items-center gap-2 text-sm">
            {connected ? (
              <span className="flex items-center gap-1 text-green-600">
                <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                Connected
              </span>
            ) : (
              <span className="flex items-center gap-1 text-red-600">
                <div className="w-2 h-2 bg-red-600 rounded-full"></div>
                Disconnected
              </span>
            )}
          </div>
        </div>
      )}

      {/* Editor Content */}
      <div className="flex-1 overflow-auto px-8 py-6 bg-white">
        <div className="max-w-4xl mx-auto">
          <EditorContent
            editor={editor}
            className="prose prose-lg prose-gray max-w-none focus:outline-none text-gray-900"
          />
        </div>
      </div>
    </div>
  );
}
