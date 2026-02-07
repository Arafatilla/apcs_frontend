/**
 * API service layer for connecting to the APCS backend
 */

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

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
        throw new Error(data.message || data.error || "An error occurred");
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

  /**
   * Get current session data
   */
  async getSession(): Promise<
    ApiResponse<{
      userId: string;
      spaceId: string | null;
      sprintId: string | null;
      id: string;
    }>
  > {
    return this.request("/session");
  }

  // ═══════════════════════════════════════════════════════════════
  // Document Review Workflow endpoints
  // ═══════════════════════════════════════════════════════════════

  async createWorkflow(data: CreateWorkflowData): Promise<ApiResponse<DocumentReviewWorkflow>> {
    return this.request<DocumentReviewWorkflow>('/workflows', {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async getCreatedWorkflows(): Promise<ApiResponse<DocumentReviewWorkflow[]>> {
    return this.request<DocumentReviewWorkflow[]>('/workflows/created');
  }

  async getAssignedWorkflows(): Promise<ApiResponse<DocumentReviewWorkflow[]>> {
    return this.request<DocumentReviewWorkflow[]>('/workflows/assigned');
  }

  async getWorkflowById(id: string): Promise<ApiResponse<DocumentReviewWorkflow>> {
    return this.request<DocumentReviewWorkflow>(`/workflows/${id}`);
  }

  async addReviewers(workflowId: string, reviewerIds: string[]): Promise<ApiResponse<DocumentReviewWorkflow>> {
    return this.request<DocumentReviewWorkflow>(`/workflows/${workflowId}/reviewers`, {
      method: 'POST',
      body: JSON.stringify({ reviewerIds })
    });
  }

  async updateReviewStatus(workflowId: string, reviewerId: string, status: 'APPROVED' | 'REJECTED'): Promise<ApiResponse<DocumentReviewWorkflow>> {
    return this.request<DocumentReviewWorkflow>(`/workflows/${workflowId}/reviewers/${reviewerId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
  }

  async addReviewComment(workflowId: string, reviewerId: string, content: string, parentId?: string): Promise<ApiResponse<ReviewComment>> {
    return this.request<ReviewComment>(`/workflows/${workflowId}/reviewers/${reviewerId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content, parentId })
    });
  }
  async inviteReviewer(email: string, name: string): Promise<ApiResponse<{ id: string; name: string; email: string; avatarUrl?: string }>> {
    return this.request<{ id: string; name: string; email: string; avatarUrl?: string }>('/workflows/invite-reviewer', {
      method: 'POST',
      body: JSON.stringify({ email, name })
    });
  }
}

export const api = new ApiService();

// Workflow Types
export interface DocumentReviewWorkflow {
  id: string;
  title: string;
  description?: string;
  documentUrl: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  status: string; // derived from reviewers
  reviewers: DocumentReviewer[];
  creator?: User;
}

export interface DocumentReviewer {
  id: string;
  workflowId: string;
  reviewerId: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  viewedAt?: string;
  reviewedAt?: string;
  reviewer?: User;
}

export interface ReviewComment {
  id: string;
  content: string;
  authorId: string;
  parentId?: string;
  createdAt: string;
  author?: User;
}

export interface CreateWorkflowData {
  title: string;
  description?: string;
  documentUrl: string; // The URL returned from file upload
  fileName: string;
  fileSize: number;
  mimeType: string;
  reviewerIds: string[];
}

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
