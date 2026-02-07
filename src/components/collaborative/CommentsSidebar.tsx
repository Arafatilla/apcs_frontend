/**
 * Comments Sidebar for Collaborative Document
 */
'use client';

import { useEffect, useState } from 'react';
import { Socket } from 'socket.io-client';

interface Comment {
  id: string;
  content: string;
  anchorData: { from: number; to: number; text: string };
  isResolved: boolean;
  userId: string;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  };
  replies: Comment[];
}

interface CommentsSidebarProps {
  documentId: string;
  socket: Socket | null;
  currentUserId: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function CommentsSidebar({
  documentId,
  socket,
  currentUserId,
  isOpen,
  onClose
}: CommentsSidebarProps) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [selectedCommentId, setSelectedCommentId] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [adding, setAdding] = useState(false);
  const [showResolved, setShowResolved] = useState(false);

  // Fetch existing comments on mount
  useEffect(() => {
    fetchComments();
  }, [documentId]);

  // Listen for new comments via socket
  useEffect(() => {
    if (!socket) return;

    const handleNewComment = (data: Comment) => {
      setComments((prev) => [data, ...prev]);
    };

    const handleCommentResolved = (data: Comment) => {
      setComments((prev) =>
        prev.map((c) =>
          c.id === data.id ? { ...c, isResolved: data.isResolved } : c
        )
      );
    };

    const handleCommentDeleted = (data: { commentId: string }) => {
      setComments((prev) => prev.filter((c) => c.id !== data.commentId));
    };

    socket.on('collab:new-comment', handleNewComment);
    socket.on('collab:comment-resolved', handleCommentResolved);
    socket.on('collab:comment-deleted', handleCommentDeleted);

    return () => {
      socket.off('collab:new-comment', handleNewComment);
      socket.off('collab:comment-resolved', handleCommentResolved);
      socket.off('collab:comment-deleted', handleCommentDeleted);
    };
  }, [socket]);

  const fetchComments = async () => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/collab-docs/${documentId}/comments`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.ok) {
        const json = await response.json();
        const data = json.data || json;
        setComments(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error('Failed to fetch comments:', error);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newComment.trim() || !socket || adding) return;

    setAdding(true);
    try {
      socket.emit('collab:add-comment', {
        documentId,
        content: newComment.trim(),
        anchorData: { from: 0, to: 0, text: '' }
      });

      setNewComment('');
    } catch (error) {
      console.error('Failed to add comment:', error);
    } finally {
      setAdding(false);
    }
  };

  const handleToggleResolve = async (commentId: string, currentResolved: boolean) => {
    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/collab-docs/${documentId}/comments/${commentId}/resolve`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.ok) {
        setComments((prev) =>
          prev.map((c) =>
            c.id === commentId ? { ...c, isResolved: !currentResolved } : c
          )
        );
      }
    } catch (error) {
      console.error('Failed to toggle resolve:', error);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!confirm('Delete this comment?')) return;

    try {
      const token = localStorage.getItem('accessToken');
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/collab-docs/${documentId}/comments/${commentId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (response.ok) {
        setComments((prev) => prev.filter((c) => c.id !== commentId));
      }
    } catch (error) {
      console.error('Failed to delete comment:', error);
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString();
  };

  const filteredComments = showResolved
    ? comments
    : comments.filter((c) => !c.isResolved);

  if (!isOpen) return null;

  return (
    <div className="w-80 bg-white border-l border-gray-200 flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-900">Comments</h3>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition"
            title="Close comments"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Filter Toggle */}
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={showResolved}
            onChange={(e) => setShowResolved(e.target.checked)}
            className="rounded text-blue-600 focus:ring-blue-500"
          />
          <span className="text-sm text-gray-600">Show resolved</span>
        </label>
      </div>

      {/* Add Comment Form */}
      <form onSubmit={handleAddComment} className="px-4 py-3 border-b border-gray-200">
        <textarea
          value={newComment}
          onChange={(e) => setNewComment(e.target.value)}
          placeholder="Add a comment..."
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none text-gray-900 placeholder-gray-500"
          disabled={adding}
        />
        <div className="flex justify-end mt-2">
          <button
            type="submit"
            disabled={!newComment.trim() || adding}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition text-sm"
          >
            {adding ? 'Adding...' : 'Add Comment'}
          </button>
        </div>
      </form>

      {/* Comments List */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {filteredComments.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <svg className="w-12 h-12 mx-auto mb-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10M7 12h4m1 8l-4-4H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-3l-4 4z" />
            </svg>
            <p className="text-sm">
              {showResolved ? 'No comments' : 'No unresolved comments'}
            </p>
          </div>
        ) : (
          filteredComments.map((comment) => (
            <div
              key={comment.id}
              className={`p-3 border rounded-lg ${
                comment.isResolved
                  ? 'bg-gray-50 border-gray-200'
                  : 'bg-white border-gray-300'
              }`}
            >
              {/* Comment Header */}
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <span className="text-sm font-medium text-gray-900">
                    {comment.user.name}
                  </span>
                  <span className="text-xs text-gray-500 ml-2">
                    {formatTime(comment.createdAt)}
                  </span>
                </div>
                
                {comment.userId === currentUserId && (
                  <button
                    onClick={() => handleDeleteComment(comment.id)}
                    className="text-gray-400 hover:text-red-600 transition"
                    title="Delete comment"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                )}
              </div>

              {/* Comment Content */}
              <p className={`text-sm mb-3 ${comment.isResolved ? 'text-gray-600 line-through' : 'text-gray-900'}`}>
                {comment.content}
              </p>

              {/* Comment Actions */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleToggleResolve(comment.id, comment.isResolved)}
                  className={`text-xs px-3 py-1 rounded-full transition ${
                    comment.isResolved
                      ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      : 'bg-green-100 text-green-700 hover:bg-green-200'
                  }`}
                >
                  {comment.isResolved ? 'Unresolve' : 'Resolve'}
                </button>
              </div>

              {/* Replies (if any) */}
              {comment.replies && comment.replies.length > 0 && (
                <div className="mt-3 ml-4 space-y-2 border-l-2 border-gray-200 pl-3">
                  {comment.replies.map((reply) => (
                    <div key={reply.id} className="text-sm">
                      <span className="font-medium text-gray-900">{reply.user.name}</span>
                      <span className="text-gray-500 text-xs ml-2">
                        {formatTime(reply.createdAt)}
                      </span>
                      <p className="text-gray-700 mt-1">{reply.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
