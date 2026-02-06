/**
 * Chat utility functions for managing chat history and localStorage
 */

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  agentType?: "workflow" | "scrum_master" | "administration";
}

export interface ChatSession {
  workspaceId: string;
  userId: string;
  messages: ChatMessage[];
  lastUpdated: string;
}

/**
 * Generate storage key for chat history
 */
export function getChatStorageKey(userId: string, workspaceId: string): string {
  return `chat_history_${userId}_${workspaceId}`;
}

/**
 * Load chat history from localStorage
 */
export function loadChatHistory(
  userId: string,
  workspaceId: string
): ChatMessage[] {
  try {
    const key = getChatStorageKey(userId, workspaceId);
    const stored = localStorage.getItem(key);
    if (!stored) return [];

    const session: ChatSession = JSON.parse(stored);
    return session.messages || [];
  } catch (error) {
    console.error("Failed to load chat history:", error);
    return [];
  }
}

/**
 * Save chat history to localStorage
 */
export function saveChatHistory(
  userId: string,
  workspaceId: string,
  messages: ChatMessage[]
): void {
  try {
    const key = getChatStorageKey(userId, workspaceId);
    const session: ChatSession = {
      workspaceId,
      userId,
      messages,
      lastUpdated: new Date().toISOString(),
    };
    localStorage.setItem(key, JSON.stringify(session));
  } catch (error) {
    console.error("Failed to save chat history:", error);
  }
}

/**
 * Clear chat history for a specific workspace
 */
export function clearChatHistory(userId: string, workspaceId: string): void {
  try {
    const key = getChatStorageKey(userId, workspaceId);
    localStorage.removeItem(key);
  } catch (error) {
    console.error("Failed to clear chat history:", error);
  }
}

/**
 * Generate unique message ID
 */
export function generateMessageId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Create a new user message
 */
export function createUserMessage(content: string): ChatMessage {
  return {
    id: generateMessageId(),
    role: "user",
    content: content.trim(),
    timestamp: new Date().toISOString(),
  };
}

/**
 * Create a new assistant message
 */
export function createAssistantMessage(
  content: string,
  agentType: "workflow" | "scrum_master" | "administration"
): ChatMessage {
  return {
    id: generateMessageId(),
    role: "assistant",
    content: content.trim(),
    timestamp: new Date().toISOString(),
    agentType,
  };
}

/**
 * Format timestamp for display
 */
export function formatMessageTime(timestamp: string): string {
  const date = new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Get agent display name
 */
export function getAgentDisplayName(
  agentType: "workflow" | "scrum_master" | "administration"
): string {
  const names = {
    workflow: "Workflow Agent",
    scrum_master: "Scrum Master",
    administration: "Admin Agent",
  };
  return names[agentType];
}

/**
 * Get agent color theme
 */
export function getAgentColor(
  agentType: "workflow" | "scrum_master" | "administration"
): string {
  const colors = {
    workflow: "indigo",
    scrum_master: "blue",
    administration: "purple",
  };
  return colors[agentType];
}
