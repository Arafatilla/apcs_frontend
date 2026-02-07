/**
 * Collaborative Documents API Client
 */
import { api } from './api';

export interface CollaborativeDocument {
  id: string;
  title: string;
  content: ArrayBuffer | null;
  textSnapshot: string | null;
  spaceId: string;
  ownerId: string;
  isActive: boolean;
  lastEditedAt: string | null;
  createdAt: string;
  updatedAt: string;
  owner: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  };
  participants: Participant[];
  _count: {
    messages: number;
    comments: number;
  };
}

export interface Participant {
  id: string;
  userId: string;
  role: 'OWNER' | 'EDITOR' | 'VIEWER';
  joinedAt: string | null;
  lastActiveAt: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  };
}

export interface ChatMessage {
  id: string;
  documentId: string;
  senderId: string;
  content: string;
  createdAt: string;
  sender: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  };
}

export interface Comment {
  id: string;
  documentId: string;
  userId: string;
  content: string;
  anchorData: {
    from: number;
    to: number;
    text: string;
  };
  parentId: string | null;
  isResolved: boolean;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  };
  replies?: Comment[];
}

export interface InvitableUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
}

// ═══════════════════════════════════════════════════════════════
// DOCUMENT CRUD
// ═══════════════════════════════════════════════════════════════

export async function createDocument(
  spaceId: string,
  title: string
): Promise<CollaborativeDocument> {
  const response = await api.post<CollaborativeDocument>(`/spaces/${spaceId}/collab-docs`, { title });
  return response.data!;
}

export async function getDocument(documentId: string): Promise<CollaborativeDocument> {
  const response = await api.get<CollaborativeDocument>(`/collab-docs/${documentId}`);
  return response.data!;
}

export async function getDocuments(spaceId?: string): Promise<CollaborativeDocument[]> {
  const url = spaceId ? `/spaces/${spaceId}/collab-docs` : '/collab-docs';
  const response = await api.get<CollaborativeDocument[]>(url);
  return response.data!;
}

export async function updateDocument(
  documentId: string,
  data: { title?: string }
): Promise<CollaborativeDocument> {
  const response = await api.patch<CollaborativeDocument>(`/collab-docs/${documentId}`, data);
  return response.data!;
}

export async function deleteDocument(documentId: string): Promise<void> {
  await api.delete(`/collab-docs/${documentId}`);
}

// ═══════════════════════════════════════════════════════════════
// PARTICIPANTS
// ═══════════════════════════════════════════════════════════════

export async function getInvitableUsers(documentId: string): Promise<InvitableUser[]> {
  const response = await api.get<InvitableUser[]>(`/collab-docs/${documentId}/invitable-users`);
  return response.data!;
}

export async function inviteParticipant(
  documentId: string,
  userId: string,
  role: 'EDITOR' | 'VIEWER'
): Promise<Participant> {
  const response = await api.post<Participant>(`/collab-docs/${documentId}/participants`, {
    userId,
    role
  });
  return response.data!;
}

export async function removeParticipant(
  documentId: string,
  userId: string
): Promise<void> {
  await api.delete(`/collab-docs/${documentId}/participants/${userId}`);
}

export async function updateParticipantRole(
  documentId: string,
  userId: string,
  role: 'EDITOR' | 'VIEWER'
): Promise<Participant> {
  const response = await api.patch<Participant>(`/collab-docs/${documentId}/participants/${userId}`, {
    role
  });
  return response.data!;
}

// ═══════════════════════════════════════════════════════════════
// CHAT MESSAGES
// ═══════════════════════════════════════════════════════════════

export async function getMessages(
  documentId: string,
  limit: number = 50,
  before?: string
): Promise<ChatMessage[]> {
  const params = new URLSearchParams({ limit: limit.toString() });
  if (before) params.append('before', before);
  
  const response = await api.get<ChatMessage[]>(`/collab-docs/${documentId}/messages?${params}`);
  return response.data!;
}

export async function sendMessage(
  documentId: string,
  content: string
): Promise<ChatMessage> {
  const response = await api.post<ChatMessage>(`/collab-docs/${documentId}/messages`, { content });
  return response.data!;
}

// ═══════════════════════════════════════════════════════════════
// COMMENTS
// ═══════════════════════════════════════════════════════════════

export async function getComments(documentId: string): Promise<Comment[]> {
  const response = await api.get<Comment[]>(`/collab-docs/${documentId}/comments`);
  return response.data!;
}

export async function addComment(
  documentId: string,
  content: string,
  anchorData: { from: number; to: number; text: string },
  parentId?: string
): Promise<Comment> {
  const response = await api.post<Comment>(`/collab-docs/${documentId}/comments`, {
    content,
    anchorData,
    parentId
  });
  return response.data!;
}

export async function toggleCommentResolved(
  documentId: string,
  commentId: string
): Promise<Comment> {
  const response = await api.patch<Comment>(
    `/collab-docs/${documentId}/comments/${commentId}/resolve`
  );
  return response.data!;
}

export async function deleteComment(
  documentId: string,
  commentId: string
): Promise<void> {
  await api.delete(`/collab-docs/${documentId}/comments/${commentId}`);
}
