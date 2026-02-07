/**
 * API service layer for connecting to the APCS backend
 */

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface User {
  id: string;
  email: string;
  name: string;
  role: "SUPERADMIN" | "ADMIN" | "USER";
  avatarUrl?: string | null;
  createdAt: string;
  updatedAt?: string;
}

interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
}

interface CreateUserData {
  email: string;
  password: string;
  name: string;
  role: "ADMIN" | "USER";
}

interface Space {
  id: string;
  name: string;
  methodology: "KANBAN" | "SCRUM";
  ownerId: string;
  owner?: User;
  createdAt: string;
  members?: SpaceMember[];
  _count?: {
    members: number;
  };
}

interface CreateSpaceData {
  name: string;
  methodology: "KANBAN" | "SCRUM";
  ownerId?: string;
}

interface SpaceMember {
  id: string;
  spaceId: string;
  userId: string;
  scrumRole?: "PRODUCT_OWNER" | "SCRUM_MASTER" | "DEVELOPER" | null;
  joinedAt: string;
  user?: User;
}

interface Invitation {
  id: string;
  email: string;
  role: "USER" | "ADMIN";
  status: "PENDING" | "ACCEPTED" | "DENIED";
  senderId: string;
  senderName?: string;
  senderEmail?: string;
  receiverId?: string;
  createdAt: string;
  respondedAt?: string;
  sender?: User;
  receiver?: User;
}

interface Sprint {
  id: string;
  spaceId: string;
  name: string;
  goal?: string;
  status: "PLANNING" | "ACTIVE" | "COMPLETED";
  startDate?: string;
  endDate?: string;
  createdAt: string;
}

type MeetingType =
  | "DAILY_STANDUP"
  | "SPRINT_PLANNING"
  | "SPRINT_REVIEW"
  | "SPRINT_RETROSPECTIVE"
  | "BACKLOG_REFINEMENT"
  | "CUSTOM";

interface Meeting {
  id: string;
  spaceId: string;
  sprintId?: string;
  title: string;
  description?: string;
  type: MeetingType;
  scheduledAt: string;
  duration: number;
  createdById: string;
  createdBy?: User;
  createdAt: string;
  updatedAt: string;
}

interface CreateMeetingData {
  title: string;
  description?: string;
  type: MeetingType;
  scheduledAt: string;
  duration: number;
  sprintId?: string;
}

interface CreateSprintData {
  name: string;
  goal?: string;
  startDate?: string;
  endDate?: string;
}

// ═══════════════════════════════════════════════════════════════
// API Service Class
// ═══════════════════════════════════════════════════════════════

class ApiService {
  private getToken(): string | null {
    if (typeof window !== "undefined") {
      return localStorage.getItem("accessToken");
    }
    return null;
  }

  private getHeaders(): HeadersInit {
    const token = this.getToken();
    const headers: HeadersInit = {
      "Content-Type": "application/json",
    };
    
    if (token) {
      (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
    }
    
    return headers;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const token = this.getToken();

    const headers: HeadersInit = {
      "Content-Type": "application/json",
      ...options.headers,
    };

    if (token) {
      (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
    }

    try {
      const url = `${API_BASE_URL}${endpoint}`;
      const response = await fetch(url, {
        ...options,
        headers,
        cache: "no-cache", // Prevent caching issues
      });

      // Check if response is JSON
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const text = await response.text();
        console.error("Non-JSON response from:", url);
        console.error("Response:", text.substring(0, 200));
        console.error("Status:", response.status);

        // If it's a 404 HTML page, the route might not be registered
        if (text.includes("Cannot GET")) {
          throw new Error(
            `API endpoint not found: ${endpoint}. The backend server may need to restart.`
          );
        }

        throw new Error(
          "Backend server not available. Make sure the server is running on port 3000."
        );
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "An error occurred");
      }

      return data;
    } catch (error) {
      if (error instanceof TypeError && error.message.includes("fetch")) {
        throw new Error(
          "Cannot connect to backend server. Make sure it is running on http://localhost:3000"
        );
      }
      if (error instanceof Error) {
        throw error;
      }
      throw new Error("Network error");
    }
  }

  // ═══════════════════════════════════════════════════════════
  // Auth endpoints
  // ═══════════════════════════════════════════════════════════

  async login(
    email: string,
    password: string
  ): Promise<ApiResponse<LoginResponse>> {
    return this.request<LoginResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  }

  async logout(): Promise<ApiResponse<void>> {
    return this.request<void>("/auth/logout", {
      method: "POST",
    });
  }

  async refreshToken(
    refreshToken: string
  ): Promise<ApiResponse<{ accessToken: string; refreshToken: string }>> {
    return this.request("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refreshToken }),
    });
  }

  async getCurrentUser(): Promise<ApiResponse<User>> {
    return this.request<User>("/users/me");
  }

  // ═══════════════════════════════════════════════════════════
  // User management endpoints
  // ═══════════════════════════════════════════════════════════

  async getUsers(
    page = 1,
    limit = 10
  ): Promise<{
    success: boolean;
    data: User[];
    pagination?: { total: number; page: number; totalPages: number };
  }> {
    const response = await this.request<{
      users: User[];
      total: number;
      page: number;
      totalPages: number;
    }>(`/users?page=${page}&limit=${limit}`);
    return {
      success: response.success,
      data: response.data?.users || [],
      pagination: response.data
        ? {
            total: response.data.total,
            page: response.data.page,
            totalPages: response.data.totalPages,
          }
        : undefined,
    };
  }

  async getUserById(id: string): Promise<ApiResponse<User>> {
    return this.request<User>(`/users/${id}`);
  }

  async createUser(userData: CreateUserData): Promise<ApiResponse<User>> {
    return this.request<User>("/users", {
      method: "POST",
      body: JSON.stringify(userData),
    });
  }

  async updateUser(
    id: string,
    userData: Partial<{ name: string; email: string }>
  ): Promise<ApiResponse<User>> {
    return this.request<User>(`/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(userData),
    });
  }

  async updateUserRole(
    id: string,
    role: "ADMIN" | "USER"
  ): Promise<ApiResponse<User>> {
    return this.request<User>(`/users/${id}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role }),
    });
  }

  async deleteUser(id: string): Promise<ApiResponse<void>> {
    return this.request<void>(`/users/${id}`, {
      method: "DELETE",
    });
  }

  async updateUserProfile(
    id: string,
    userData: Partial<{ name: string; email: string; password: string }>
  ): Promise<ApiResponse<User>> {
    return this.request<User>(`/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(userData),
    });
  }

  async uploadAvatar(
    id: string,
    file: File
  ): Promise<ApiResponse<{ avatarUrl: string }>> {
    const token = this.getToken();
    
    const formData = new FormData();
    formData.append("avatar", file);

    try {
      const url = `${API_BASE_URL}/users/${id}/avatar`;
      const response = await fetch(url, {
        method: "PUT",
        headers: {
          Authorization: token ? `Bearer ${token}` : "",
        },
        body: formData,
        cache: "no-cache",
      });

      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error("Invalid response from server");
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to upload avatar");
      }

      return data;
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error("Failed to upload avatar");
    }
  }

  async deleteAvatar(id: string): Promise<ApiResponse<void>> {
    return this.request<void>(`/users/${id}/avatar`, {
      method: "DELETE",
    });
  }

  // ═══════════════════════════════════════════════════════════
  // Invitation endpoints
  // ═══════════════════════════════════════════════════════════

  async createInvitation(
    email: string,
    role: "USER" | "ADMIN"
  ): Promise<ApiResponse<Invitation>> {
    return this.request<Invitation>("/invitations", {
      method: "POST",
      body: JSON.stringify({ email, role }),
    });
  }

  async getInvitations(): Promise<ApiResponse<Invitation[]>> {
    return this.request<Invitation[]>("/invitations");
  }

  async checkInvitations(email: string): Promise<ApiResponse<Invitation[]>> {
    return this.request<Invitation[]>(
      `/invitations/check/${encodeURIComponent(email)}`
    );
  }

  async acceptInvitation(
    id: string,
    email: string,
    password: string,
    name: string
  ): Promise<ApiResponse<{ user: User; invitation: Invitation }>> {
    return this.request<{ user: User; invitation: Invitation }>(
      `/invitations/${id}/accept`,
      {
        method: "POST",
        body: JSON.stringify({ email, password, name }),
      }
    );
  }

  async denyInvitation(
    id: string,
    email: string
  ): Promise<ApiResponse<Invitation>> {
    return this.request<Invitation>(`/invitations/${id}/deny`, {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  }

  async cancelInvitation(id: string): Promise<ApiResponse<void>> {
    return this.request<void>(`/invitations/${id}`, {
      method: "DELETE",
    });
  }

  // ═══════════════════════════════════════════════════════════
  // Space/Workspace endpoints
  // ═══════════════════════════════════════════════════════════

  async createSpace(data: CreateSpaceData): Promise<ApiResponse<Space>> {
    return this.request<Space>("/spaces", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getSpaces(
    page = 1,
    limit = 10
  ): Promise<{
    success: boolean;
    data: Space[];
    pagination?: { total: number; page: number; totalPages: number };
  }> {
    const response = await this.request<{
      spaces: Space[];
      total: number;
      page: number;
      totalPages: number;
    }>(`/spaces?page=${page}&limit=${limit}`);
    return {
      success: response.success,
      data: response.data?.spaces || [],
      pagination: response.data
        ? {
            total: response.data.total,
            page: response.data.page,
            totalPages: response.data.totalPages,
          }
        : undefined,
    };
  }

  async getMySpaces(): Promise<ApiResponse<Space[]>> {
    return this.request<Space[]>("/spaces/my");
  }

  async getSpaceById(id: string): Promise<ApiResponse<Space>> {
    return this.request<Space>(`/spaces/${id}`);
  }

  async updateSpace(
    id: string,
    data: Partial<{ name: string; methodology: "KANBAN" | "SCRUM" }>
  ): Promise<ApiResponse<Space>> {
    return this.request<Space>(`/spaces/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async deleteSpace(id: string): Promise<ApiResponse<void>> {
    return this.request<void>(`/spaces/${id}`, {
      method: "DELETE",
    });
  }

  // ═══════════════════════════════════════════════════════════
  // Space member endpoints
  // ═══════════════════════════════════════════════════════════

  async addSpaceMember(
    spaceId: string,
    userId: string,
    scrumRole?: "PRODUCT_OWNER" | "SCRUM_MASTER" | "DEVELOPER"
  ): Promise<ApiResponse<SpaceMember>> {
    return this.request<SpaceMember>(`/spaces/${spaceId}/members`, {
      method: "POST",
      body: JSON.stringify({ userId, scrumRole }),
    });
  }

  async getSpaceMembers(spaceId: string): Promise<ApiResponse<SpaceMember[]>> {
    return this.request<SpaceMember[]>(`/spaces/${spaceId}/members`);
  }

  async updateMemberRole(
    spaceId: string,
    userId: string,
    scrumRole: "PRODUCT_OWNER" | "SCRUM_MASTER" | "DEVELOPER"
  ): Promise<ApiResponse<SpaceMember>> {
    return this.request<SpaceMember>(`/spaces/${spaceId}/members/${userId}`, {
      method: "PATCH",
      body: JSON.stringify({ scrumRole }),
    });
  }

  async removeSpaceMember(
    spaceId: string,
    userId: string
  ): Promise<ApiResponse<void>> {
    return this.request<void>(`/spaces/${spaceId}/members/${userId}`, {
      method: "DELETE",
    });
  }

  // ═══════════════════════════════════════════════════════════
  // Sprint endpoints (SCRUM spaces only)
  // ═══════════════════════════════════════════════════════════

  async createSprint(
    spaceId: string,
    data: CreateSprintData
  ): Promise<ApiResponse<Sprint>> {
    return this.request<Sprint>(`/spaces/${spaceId}/sprints`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getSpaceSprints(spaceId: string): Promise<ApiResponse<Sprint[]>> {
    return this.request<Sprint[]>(`/spaces/${spaceId}/sprints`);
  }

  async getActiveSprint(spaceId: string): Promise<ApiResponse<Sprint>> {
    return this.request<Sprint>(`/spaces/${spaceId}/sprints/active`);
  }

  async getSprintById(id: string): Promise<ApiResponse<Sprint>> {
    return this.request<Sprint>(`/sprints/${id}`);
  }

  async updateSprint(
    id: string,
    data: Partial<CreateSprintData>
  ): Promise<ApiResponse<Sprint>> {
    return this.request<Sprint>(`/sprints/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async updateSprintStatus(
    id: string,
    status: "PLANNING" | "ACTIVE" | "COMPLETED"
  ): Promise<ApiResponse<Sprint>> {
    return this.request<Sprint>(`/sprints/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  }

  async deleteSprint(id: string): Promise<ApiResponse<void>> {
    return this.request<void>(`/sprints/${id}`, {
      method: "DELETE",
    });
  }

  // ═══════════════════════════════════════════════════════════
  // Meeting endpoints (SCRUM spaces only)
  // ═══════════════════════════════════════════════════════════

  async createMeeting(
    spaceId: string,
    data: CreateMeetingData
  ): Promise<ApiResponse<Meeting>> {
    return this.request<Meeting>(`/spaces/${spaceId}/meetings`, {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getSpaceMeetings(spaceId: string): Promise<ApiResponse<Meeting[]>> {
    return this.request<Meeting[]>(`/spaces/${spaceId}/meetings`);
  }

  async getMeetingById(id: string): Promise<ApiResponse<Meeting>> {
    return this.request<Meeting>(`/meetings/${id}`);
  }

  async updateMeeting(
    id: string,
    data: Partial<CreateMeetingData>
  ): Promise<ApiResponse<Meeting>> {
    return this.request<Meeting>(`/meetings/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async deleteMeeting(id: string): Promise<ApiResponse<void>> {
    return this.request<void>(`/meetings/${id}`, {
      method: "DELETE",
    });
  }

  // ═══════════════════════════════════════════════════════════
  // Chat / Agent endpoints
  // ═══════════════════════════════════════════════════════════

  /**
   * Send message to agent with streaming response
   * Returns an async generator that yields response chunks
   */
  async *streamAgentMessage(
    agentId: "workflow_agent" | "scrum_master_agent" | "administration_agent",
    message: string,
    sessionId: string,
    context: {
      user_id: string;
      space_id: string;
      sprint_id?: string | null;
    }
  ): AsyncGenerator<string, void, unknown> {
    const AGENT_API_URL =
      process.env.NEXT_PUBLIC_AGENT_API_URL || "http://localhost:8000";

    try {
      const response = await fetch(`${AGENT_API_URL}/v1/runs/stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message,
          session_id: sessionId,
          context,
          stream: true,
        }),
      });

      if (!response.ok) {
        throw new Error(`Agent API error: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("No response body");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            const data = line.slice(6);
            if (data === "[DONE]") return;

            try {
              const parsed = JSON.parse(data);
              if (parsed.content) {
                yield parsed.content;
              }
            } catch {
              // Skip invalid JSON
              continue;
            }
          }
        }
      }
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      throw new Error("Failed to communicate with agent");
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // Document Management Methods
  // ═══════════════════════════════════════════════════════════════

  // Create folder
  async createFolder(spaceId: string, data: CreateDocumentData): Promise<ApiResponse<Document>> {
    const response = await fetch(`${API_BASE_URL}/spaces/${spaceId}/documents`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify(data)
    });
    return response.json();
  }

  // Upload document with file
  async uploadDocument(spaceId: string, file: File, data: Partial<CreateDocumentData>): Promise<ApiResponse<Document>> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', data.name || file.name);
    formData.append('type', 'FILE');
    if (data.parentId) formData.append('parentId', data.parentId);
    if (data.visibility) formData.append('visibility', data.visibility);
    if (data.description) formData.append('description', data.description);

    const headers = this.getHeaders();
    delete (headers as any)['Content-Type']; // Let browser set multipart boundary

    const response = await fetch(`${API_BASE_URL}/spaces/${spaceId}/documents`, {
      method: "POST",
      headers,
      body: formData
    });
    return response.json();
  }

  // List documents in folder/root
  async listDocuments(spaceId: string, parentId?: string): Promise<ApiResponse<Document[]>> {
    const url = new URL(`${API_BASE_URL}/spaces/${spaceId}/documents`);
    if (parentId) url.searchParams.set('parentId', parentId);
    
    const response = await fetch(url.toString(), {
      headers: this.getHeaders()
    });
    return response.json();
  }

  // Get full document tree
  async getDocumentTree(spaceId: string): Promise<ApiResponse<Document[]>> {
    const response = await fetch(`${API_BASE_URL}/spaces/${spaceId}/documents/tree`, {
      headers: this.getHeaders()
    });
    return response.json();
  }

  // Get single document
  async getDocument(documentId: string): Promise<ApiResponse<Document>> {
    const response = await fetch(`${API_BASE_URL}/documents/${documentId}`, {
      headers: this.getHeaders()
    });
    return response.json();
  }

  // Update document metadata
  async updateDocument(documentId: string, data: UpdateDocumentData): Promise<ApiResponse<Document>> {
    const response = await fetch(`${API_BASE_URL}/documents/${documentId}`, {
      method: "PUT",
      headers: this.getHeaders(),
      body: JSON.stringify(data)
    });
    return response.json();
  }

  // Move document to different folder
  async moveDocument(documentId: string, parentId: string | null, spaceId?: string): Promise<ApiResponse<Document>> {
    const response = await fetch(`${API_BASE_URL}/documents/${documentId}/move`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify({ parentId, spaceId })
    });
    return response.json();
  }

  // Delete document
  async deleteDocument(documentId: string): Promise<ApiResponse<void>> {
    const response = await fetch(`${API_BASE_URL}/documents/${documentId}`, {
      method: "DELETE",
      headers: this.getHeaders()
    });
    return response.json();
  }

  // Download document
  async downloadDocument(documentId: string): Promise<Blob> {
    const response = await fetch(`${API_BASE_URL}/documents/${documentId}/download`, {
      headers: this.getHeaders()
    });
    
    if (!response.ok) {
      throw new Error('Failed to download file');
    }
    
    return response.blob();
  }

  // Get document permissions
  async getDocumentPermissions(documentId: string): Promise<ApiResponse<DocumentPermission[]>> {
    const response = await fetch(`${API_BASE_URL}/documents/${documentId}/permissions`, {
      headers: this.getHeaders()
    });
    return response.json();
  }

  // Add/update permission
  async addDocumentPermission(documentId: string, userId: string, role: DocumentRole): Promise<ApiResponse<DocumentPermission>> {
    const response = await fetch(`${API_BASE_URL}/documents/${documentId}/permissions`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify({ userId, role })
    });
    return response.json();
  }

  // Remove permission
  async removeDocumentPermission(documentId: string, userId: string): Promise<ApiResponse<void>> {
    const response = await fetch(`${API_BASE_URL}/documents/${documentId}/permissions/${userId}`, {
      method: "DELETE",
      headers: this.getHeaders()
    });
    return response.json();
  }
}

// ═══════════════════════════════════════════════════════════════
// Document Management Types
// ═══════════════════════════════════════════════════════════════

export enum DocumentType {
  FOLDER = "FOLDER",
  FILE = "FILE"
}

export enum DocumentRole {
  OWNER = "OWNER",
  EDITOR = "EDITOR",
  VIEWER = "VIEWER"
}

export enum DocumentVisibility {
  PUBLIC = "PUBLIC",
  PRIVATE = "PRIVATE"
}

export interface Document {
  id: string;
  name: string;
  type: DocumentType;
  fileUrl?: string | null;
  fileName?: string | null;
  fileSize?: number | null;
  mimeType?: string | null;
  spaceId: string;
  parentId?: string | null;
  path: string;
  visibility: DocumentVisibility;
  createdBy: string;
  description?: string | null;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  creator: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  };
  parent?: {
    id: string;
    name: string;
  } | null;
  permissions?: DocumentPermission[];
  _count?: {
    children: number;
    comments: number;
  };
}

export interface DocumentPermission {
  id: string;
  documentId: string;
  userId: string;
  role: DocumentRole;
  grantedBy: string;
  grantedAt: string;
  user?: {
    id: string;
    name: string;
    email: string;
    avatarUrl: string | null;
  };
}

export interface CreateDocumentData {
  name: string;
  type: DocumentType;
  parentId?: string;
  visibility?: DocumentVisibility;
  description?: string;
}

export interface UpdateDocumentData {
  name?: string;
  description?: string;
  visibility?: DocumentVisibility;
}

export const api = new ApiService();
export type {
  User,
  CreateUserData,
  ApiResponse,
  LoginResponse,
  Space,
  CreateSpaceData,
  SpaceMember,
  Invitation,
  Sprint,
  CreateSprintData,
  Meeting,
  MeetingType,
  CreateMeetingData,
};
