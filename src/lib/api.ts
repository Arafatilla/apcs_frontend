/**
 * API service layer for connecting to the backend
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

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
    role: 'SUPERADMIN' | 'ADMIN' | 'USER';
    createdAt: string;
    updatedAt: string;
}

interface LoginResponse {
    user: User;
    accessToken: string;
    refreshToken: string;
}

interface CreateUserData {
    email: string;
    password: string;
    name: string;
    role: 'ADMIN' | 'USER';
}

interface Space {
    id: string;
    name: string;
    methodology: 'KANBAN' | 'SCRUM';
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
    methodology: 'KANBAN' | 'SCRUM';
    ownerId?: string;
}

interface SpaceMember {
    id: string;
    spaceId: string;
    userId: string;
    scrumRole?: 'PRODUCT_OWNER' | 'SCRUM_MASTER' | 'DEVELOPER' | null;
    joinedAt: string;
    user?: User;
}

class ApiService {
    private getToken(): string | null {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('accessToken');
        }
        return null;
    }

    private async request<T>(
        endpoint: string,
        options: RequestInit = {}
    ): Promise<ApiResponse<T>> {
        const token = this.getToken();
        
        const headers: HeadersInit = {
            'Content-Type': 'application/json',
            ...options.headers,
        };

        if (token) {
            (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
        }

        try {
            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                ...options,
                headers,
            });

            // Check if response is JSON
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                // Got HTML or non-JSON response - likely server not running or wrong URL
                const text = await response.text();
                console.error('Non-JSON response:', text.substring(0, 200));
                throw new Error('Backend server not available. Make sure the server is running on port 3001.');
            }

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'An error occurred');
            }

            return data;
        } catch (error) {
            if (error instanceof TypeError && error.message.includes('fetch')) {
                throw new Error('Cannot connect to backend server. Make sure it is running on http://localhost:3001');
            }
            if (error instanceof Error) {
                throw error;
            }
            throw new Error('Network error');
        }
    }

    // Auth endpoints
    async login(email: string, password: string): Promise<ApiResponse<LoginResponse>> {
        return this.request<LoginResponse>('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });
    }

    async logout(): Promise<ApiResponse<void>> {
        return this.request<void>('/auth/logout', {
            method: 'POST',
        });
    }

    async refreshToken(refreshToken: string): Promise<ApiResponse<{ accessToken: string; refreshToken: string }>> {
        return this.request('/auth/refresh', {
            method: 'POST',
            body: JSON.stringify({ refreshToken }),
        });
    }

    async getCurrentUser(): Promise<ApiResponse<User>> {
        return this.request<User>('/users/me');
    }

    // User management endpoints
    async getUsers(page = 1, limit = 10): Promise<{ success: boolean; data: User[]; pagination?: { total: number; page: number; totalPages: number } }> {
        const response = await this.request<{ users: User[]; total: number; page: number; totalPages: number }>(`/users?page=${page}&limit=${limit}`);
        return {
            success: response.success,
            data: response.data?.users || [],
            pagination: response.data ? {
                total: response.data.total,
                page: response.data.page,
                totalPages: response.data.totalPages
            } : undefined
        };
    }

    async getUserById(id: string): Promise<ApiResponse<User>> {
        return this.request<User>(`/users/${id}`);
    }

    async createUser(userData: CreateUserData): Promise<ApiResponse<User>> {
        return this.request<User>('/users', {
            method: 'POST',
            body: JSON.stringify(userData),
        });
    }

    async updateUser(id: string, userData: Partial<{ name: string; email: string }>): Promise<ApiResponse<User>> {
        return this.request<User>(`/users/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(userData),
        });
    }

    async updateUserRole(id: string, role: 'ADMIN' | 'USER'): Promise<ApiResponse<User>> {
        return this.request<User>(`/users/${id}/role`, {
            method: 'PATCH',
            body: JSON.stringify({ role }),
        });
    }

    async deleteUser(id: string): Promise<ApiResponse<void>> {
        return this.request<void>(`/users/${id}`, {
            method: 'DELETE',
        });
    }

    // Space/Workspace endpoints
    async createSpace(data: CreateSpaceData): Promise<ApiResponse<Space>> {
        return this.request<Space>('/spaces', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async getSpaces(page = 1, limit = 10): Promise<{ success: boolean; data: Space[]; pagination?: { total: number; page: number; totalPages: number } }> {
        const response = await this.request<{ spaces: Space[]; total: number; page: number; totalPages: number }>(`/spaces?page=${page}&limit=${limit}`);
        return {
            success: response.success,
            data: response.data?.spaces || [],
            pagination: response.data ? {
                total: response.data.total,
                page: response.data.page,
                totalPages: response.data.totalPages
            } : undefined
        };
    }

    async getMySpaces(): Promise<ApiResponse<Space[]>> {
        return this.request<Space[]>('/spaces/my');
    }

    async getSpaceById(id: string): Promise<ApiResponse<Space>> {
        return this.request<Space>(`/spaces/${id}`);
    }

    async deleteSpace(id: string): Promise<ApiResponse<void>> {
        return this.request<void>(`/spaces/${id}`, {
            method: 'DELETE',
        });
    }

    // Space member endpoints
    async addSpaceMember(spaceId: string, userId: string, scrumRole?: 'PRODUCT_OWNER' | 'SCRUM_MASTER' | 'DEVELOPER'): Promise<ApiResponse<SpaceMember>> {
        return this.request<SpaceMember>(`/spaces/${spaceId}/members`, {
            method: 'POST',
            body: JSON.stringify({ userId, scrumRole }),
        });
    }

    async getSpaceMembers(spaceId: string): Promise<ApiResponse<SpaceMember[]>> {
        return this.request<SpaceMember[]>(`/spaces/${spaceId}/members`);
    }

    async removeSpaceMember(spaceId: string, userId: string): Promise<ApiResponse<void>> {
        return this.request<void>(`/spaces/${spaceId}/members/${userId}`, {
            method: 'DELETE',
        });
    }
}

export const api = new ApiService();
export type { User, CreateUserData, ApiResponse, LoginResponse, Space, CreateSpaceData, SpaceMember };
