/**
 * Document Validation Workflow Types and Utilities
 * Connected to Backend API
 */

import { api, DocumentReviewWorkflow, DocumentReviewer } from "./api";

// ═══════════════════════════════════════════════════════════════
// Types
// ═══════════════════════════════════════════════════════════════

export type ValidationStatus = 'pending' | 'approved' | 'rejected';

export interface ValidationComment {
  id: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface Validator {
  id: string;
  userId: string;
  userName: string;
  userEmail?: string;
  avatarUrl?: string;
  status: ValidationStatus;
  note?: string; // Note from document owner to validator
  comments: ValidationComment[];
  notifiedAt?: string;
  validatedAt?: string;
  order: number;
}

export interface Document {
  id: string;
  title: string;
  description?: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  fileType?: string;
  createdById: string;
  createdByName: string;
  createdByEmail?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentWorkflow {
  id: string;
  document: Document;
  validators: Validator[];
  status: 'draft' | 'in_progress' | 'completed' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

// ═══════════════════════════════════════════════════════════════
// Mappers
// ═══════════════════════════════════════════════════════════════

function mapBackendToFrontend(backendWorkflow: DocumentReviewWorkflow): DocumentWorkflow {
  const validators: Validator[] = backendWorkflow.reviewers.map((r, index) => ({
    id: r.id,
    userId: r.reviewerId,
    userName: r.reviewer?.name || 'Unknown User',
    userEmail: r.reviewer?.email,
    avatarUrl: r.reviewer?.avatarUrl || undefined,
    status: r.status.toLowerCase() as ValidationStatus,
    note: undefined, // Backend doesn't support notes on reviewers yet
    comments: [], // Comments stored differently in backend, need update if supported
    notifiedAt: undefined,
    validatedAt: r.reviewedAt,
    order: index, // Order maintained by array position
  }));

  const allApproved = validators.length > 0 && validators.every(v => v.status === 'approved');
  const anyRejected = validators.some(v => v.status === 'rejected');

  let status: DocumentWorkflow['status'] = 'draft';
  if (validators.length > 0) status = 'in_progress';
  if (allApproved) status = 'completed';
  if (anyRejected) status = 'rejected';

  // Override if backend has status (it does, but simple string)

  return {
    id: backendWorkflow.id,
    document: {
      id: backendWorkflow.id, // Document ID same as workflow ID in this simple model? Or virtual.
      title: backendWorkflow.title,
      description: backendWorkflow.description,
      fileUrl: backendWorkflow.documentUrl,
      fileName: backendWorkflow.fileName,
      fileSize: backendWorkflow.fileSize,
      fileType: backendWorkflow.mimeType,
      createdById: backendWorkflow.createdBy,
      createdByName: backendWorkflow.creator?.name || 'Unknown',
      createdByEmail: backendWorkflow.creator?.email,
      createdAt: backendWorkflow.createdAt,
      updatedAt: backendWorkflow.updatedAt,
    },
    validators,
    status,
    createdAt: backendWorkflow.createdAt,
    updatedAt: backendWorkflow.updatedAt,
  };
}
//
// ═══════════════════════════════════════════════════════════════
// Workflow Operations (Async API Calls)
// ═══════════════════════════════════════════════════════════════

export async function getWorkflows(spaceId: string): Promise<DocumentWorkflow[]> {
  // Note: spaceId is currently ignored by backend as workflows are user-centric
  try {
    const response = await api.getCreatedWorkflows();
    if (response && Array.isArray(response.data)) {
      return response.data.map(mapBackendToFrontend);
    }
    return [];
  } catch (error) {
    console.error("Failed to fetch workflows:", error);
    return [];
  }
}

export async function getAssignedWorkflows(): Promise<DocumentWorkflow[]> {
  try {
    const response = await api.getAssignedWorkflows();
    if (response && Array.isArray(response.data)) {
      return response.data.map(mapBackendToFrontend);
    }
    return [];
  } catch (error) {
    console.error("Failed to fetch assigned workflows:", error);
    return [];
  }
}

export async function createWorkflow(
  spaceId: string,
  document: Omit<Document, 'id' | 'createdAt' | 'updatedAt'>
): Promise<DocumentWorkflow> {
  const response = await api.createWorkflow({
    title: document.title,
    description: document.description,
    documentUrl: document.fileUrl || "https://example.com/placeholder",
    fileName: document.fileName || "unknown.pdf",
    fileSize: document.fileSize || 0,
    mimeType: document.fileType || "application/pdf",
    reviewerIds: [] // Initially empty
  });

  // Backend returns the created object directly
  const workflowDatum = response as unknown as DocumentReviewWorkflow;
  if (!workflowDatum || !workflowDatum.id) {
    console.error("API Unexpected Response:", response);
    throw new Error("Failed to create workflow - invalid response from server");
  }

  return mapBackendToFrontend(workflowDatum);
}

export async function addValidator(
  spaceId: string,
  workflowId: string,
  validator: {
    userId: string;
    userName: string;
    userEmail?: string;
    avatarUrl?: string;
    note?: string;
  },
  position?: number
): Promise<DocumentWorkflow | null> {
  // Check if validator is external (placeholder ID) and needs invitation
  let userIdToUse = validator.userId;
  if (userIdToUse.startsWith("external-") && validator.userEmail) {
    try {
      const invitedUser = await api.inviteReviewer(validator.userEmail, validator.userName);
      // Api returns user object directly (unwrapped in implementation)
      if (invitedUser && (invitedUser as any).id) {
        userIdToUse = (invitedUser as any).id;
      }
    } catch (err) {
      console.error("Failed to verify user:", err);
      throw err; // Stop and re-throw so the UI can catch the specific error
    }
  }

  try {
    const response = await api.addReviewers(workflowId, [userIdToUse]);
    const workflowDatum = response as unknown as DocumentReviewWorkflow;

    if (workflowDatum && workflowDatum.id) {
      return mapBackendToFrontend(workflowDatum);
    }
    return null;
  } catch (e) {
    console.error("Failed to add validator:", e);
    return null;
  }
}

export async function removeValidator(
  spaceId: string,
  workflowId: string,
  validatorId: string
): Promise<DocumentWorkflow | null> {
  // Backend doesn't support removing reviewers yet via API!
  // Fallback to local filtering for UI demo, but this won't persist to DB.
  // Ideally, implemented DELETE endpoint.
  console.warn("Remove validator not implemented in backend API yet");
  return null;
}

export async function updateValidatorStatus(
  spaceId: string,
  workflowId: string,
  validatorId: string,
  status: ValidationStatus
): Promise<DocumentWorkflow | null> {
  // Backend API status update is for the workflow itself? Or specific reviewer??
  // Backend `PATCH /workflows/:id/status` updates WORKFLOW status?
  // Wait, backend `updateReviewStatus` implemented in controller updates the status of the CURRENT user (reviewer).
  // It doesn't take validatorId (it uses req.user).
  // So this function only works if called by the reviewer themselves.

  // However, the UI allows "Owner" to update status? Usually only reviewer updates their status.
  // If the UI is simulating "Acting as Validator", then the current user context matters.

  // Status in API expects 'APPROVED' | 'REJECTED'
  if (status === 'pending') return null; // Can't revert to pending in this API model yet

  try {
    const response = await api.updateReviewStatus(workflowId, validatorId, status.toUpperCase() as 'APPROVED' | 'REJECTED');
    const workflowDatum = response as unknown as DocumentReviewWorkflow;

    if (workflowDatum && workflowDatum.id) {
      return mapBackendToFrontend(workflowDatum);
    }
    return null;
  } catch (e) {
    console.error("Failed to update status:", e);
    return null;
  }
}

export async function addComment(
  spaceId: string,
  workflowId: string,
  validatorId: string,
  comment: {
    authorId: string;
    authorName: string;
    content: string;
  }
): Promise<DocumentWorkflow | null> {
  try {
    // Backend `addReviewComment` adds comment to the workflow/reviewer.
    // It uses current user as author.
    await api.addReviewComment(workflowId, validatorId, comment.content);
    // Refetch fresh workflow
    const response = await api.getWorkflowById(workflowId);
    const workflowDatum = response as unknown as DocumentReviewWorkflow;

    if (workflowDatum && workflowDatum.id) {
      return mapBackendToFrontend(workflowDatum);
    }
    return null;
  } catch (e) {
    console.error("Failed to add comment:", e);
    return null;
  }
}

export async function updateValidatorNote(
  spaceId: string,
  workflowId: string,
  validatorId: string,
  note: string
): Promise<DocumentWorkflow | null> {
  console.warn("Notes not implemented API backend");
  return null;
}

export async function resendNotification(
  spaceId: string,
  workflowId: string,
  validatorId: string
): Promise<DocumentWorkflow | null> {
  console.log("Mock notification resend");
  const response = await api.getWorkflowById(workflowId);
  const workflowDatum = response as unknown as DocumentReviewWorkflow;

  if (workflowDatum && workflowDatum.id) {
    return mapBackendToFrontend(workflowDatum);
  }
  return null;
}

export async function deleteWorkflow(spaceId: string, workflowId: string): Promise<boolean> {
  // Backend DELETE endpoint not implemented yet?
  // Check API summary... "POST /api/workflows" ... no DELETE mentioned in `ApiService` update I made.
  console.warn("Delete workflow not implemented in backend");
  return false;
}

// ═══════════════════════════════════════════════════════════════
// Utility Functions
// ═══════════════════════════════════════════════════════════════

export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(part => part.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('');
}

export function getStatusColor(status: ValidationStatus): {
  border: string;
  bg: string;
  text: string;
  ring: string;
} {
  switch (status) {
    case 'approved':
      return {
        border: 'border-emerald-500',
        bg: 'bg-emerald-50 dark:bg-emerald-950/30',
        text: 'text-emerald-600 dark:text-emerald-400',
        ring: 'ring-emerald-500/30',
      };
    case 'rejected':
      return {
        border: 'border-red-500',
        bg: 'bg-red-50 dark:bg-red-950/30',
        text: 'text-red-600 dark:text-red-400',
        ring: 'ring-red-500/30',
      };
    default:
      return {
        border: 'border-zinc-300 dark:border-zinc-600',
        bg: 'bg-zinc-50 dark:bg-zinc-800',
        text: 'text-zinc-500 dark:text-zinc-400',
        ring: 'ring-zinc-300/30 dark:ring-zinc-600/30',
      };
  }
}