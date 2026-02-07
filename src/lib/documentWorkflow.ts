/**
 * Document Validation Workflow Types and Utilities
 */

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
// Local Storage Persistence (for demo purposes)
// ═══════════════════════════════════════════════════════════════

const STORAGE_KEY = 'document_workflows';

export function getWorkflows(spaceId: string): DocumentWorkflow[] {
  if (typeof window === 'undefined') return [];
  const key = `${STORAGE_KEY}_${spaceId}`;
  const stored = localStorage.getItem(key);
  if (!stored) {
    console.log('📋 [Workflow] No workflows found in localStorage for space:', spaceId);
    return [];
  }
  try {
    const workflows = JSON.parse(stored);
    console.log('📋 [Workflow] Loaded', workflows.length, 'workflow(s) from localStorage');
    return workflows;
  } catch {
    console.error('❌ [Workflow] Failed to parse workflows from localStorage');
    return [];
  }
}

export function saveWorkflows(spaceId: string, workflows: DocumentWorkflow[]): void {
  if (typeof window === 'undefined') return;
  const key = `${STORAGE_KEY}_${spaceId}`;
  localStorage.setItem(key, JSON.stringify(workflows));
  console.log('💾 [Workflow] Saved', workflows.length, 'workflow(s) to localStorage');
  console.log('💡 [Workflow] Demo Mode: Data stored in browser only (not in database)');
}

export function getWorkflowById(spaceId: string, workflowId: string): DocumentWorkflow | null {
  const workflows = getWorkflows(spaceId);
  return workflows.find(w => w.id === workflowId) || null;
}

// ═══════════════════════════════════════════════════════════════
// Workflow Operations
// ═══════════════════════════════════════════════════════════════

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function createWorkflow(
  spaceId: string,
  document: Omit<Document, 'id' | 'createdAt' | 'updatedAt'>
): DocumentWorkflow {
  const now = new Date().toISOString();
  const workflow: DocumentWorkflow = {
    id: generateId(),
    document: {
      ...document,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    },
    validators: [],
    status: 'draft',
    createdAt: now,
    updatedAt: now,
  };

  const workflows = getWorkflows(spaceId);
  workflows.push(workflow);
  saveWorkflows(spaceId, workflows);
  console.log('✅ [Workflow] Created new workflow:', workflow.id, '-', workflow.document.title);

  return workflow;
}

export function addValidator(
  spaceId: string,
  workflowId: string,
  validator: {
    userId: string;
    userName: string;
    userEmail?: string;
    avatarUrl?: string;
    note?: string;
  },
  position?: number // If undefined, add at end
): DocumentWorkflow | null {
  const workflows = getWorkflows(spaceId);
  const workflow = workflows.find(w => w.id === workflowId);
  if (!workflow) return null;

  const newValidator: Validator = {
    id: generateId(),
    userId: validator.userId,
    userName: validator.userName,
    userEmail: validator.userEmail,
    avatarUrl: validator.avatarUrl,
    status: 'pending',
    note: validator.note,
    comments: [],
    order: 0,
  };

  // Insert at position or at end
  const insertPos = position !== undefined ? position : workflow.validators.length;
  workflow.validators.splice(insertPos, 0, newValidator);

  // Recalculate order
  workflow.validators.forEach((v, idx) => {
    v.order = idx;
  });

  workflow.updatedAt = new Date().toISOString();
  
  // If we have validators and status is draft, change to in_progress
  if (workflow.validators.length > 0 && workflow.status === 'draft') {
    workflow.status = 'in_progress';
  }

  saveWorkflows(spaceId, workflows);
  console.log('➕ [Workflow] Added validator:', validator.userName, 'to workflow:', workflow.id);
  return workflow;
}

export function removeValidator(
  spaceId: string,
  workflowId: string,
  validatorId: string
): DocumentWorkflow | null {
  const workflows = getWorkflows(spaceId);
  const workflow = workflows.find(w => w.id === workflowId);
  if (!workflow) return null;

  workflow.validators = workflow.validators.filter(v => v.id !== validatorId);

  // Recalculate order
  workflow.validators.forEach((v, idx) => {
    v.order = idx;
  });

  workflow.updatedAt = new Date().toISOString();
  saveWorkflows(spaceId, workflows);
  console.log('➖ [Workflow] Removed validator from workflow:', workflowId);
  return workflow;
}

export function updateValidatorStatus(
  spaceId: string,
  workflowId: string,
  validatorId: string,
  status: ValidationStatus
): DocumentWorkflow | null {
  const workflows = getWorkflows(spaceId);
  const workflow = workflows.find(w => w.id === workflowId);
  if (!workflow) return null;

  const validator = workflow.validators.find(v => v.id === validatorId);
  if (!validator) return null;

  validator.status = status;
  validator.validatedAt = new Date().toISOString();

  // Update overall workflow status
  const allApproved = workflow.validators.every(v => v.status === 'approved');
  const anyRejected = workflow.validators.some(v => v.status === 'rejected');

  if (anyRejected) {
    workflow.status = 'rejected';
  } else if (allApproved && workflow.validators.length > 0) {
    workflow.status = 'completed';
  } else {
    workflow.status = 'in_progress';
  }

  workflow.updatedAt = new Date().toISOString();
  saveWorkflows(spaceId, workflows);
  console.log('✓ [Workflow] Updated validator status to:', status, 'for workflow:', workflowId);
  return workflow;
}

export function addComment(
  spaceId: string,
  workflowId: string,
  validatorId: string,
  comment: {
    authorId: string;
    authorName: string;
    content: string;
  }
): DocumentWorkflow | null {
  const workflows = getWorkflows(spaceId);
  const workflow = workflows.find(w => w.id === workflowId);
  if (!workflow) return null;

  const validator = workflow.validators.find(v => v.id === validatorId);
  if (!validator) return null;

  const newComment: ValidationComment = {
    id: generateId(),
    authorId: comment.authorId,
    authorName: comment.authorName,
    content: comment.content,
    createdAt: new Date().toISOString(),
  };

  validator.comments.push(newComment);
  workflow.updatedAt = new Date().toISOString();
  saveWorkflows(spaceId, workflows);
  console.log('💬 [Workflow] Added comment by:', comment.authorName);
  return workflow;
}

export function updateValidatorNote(
  spaceId: string,
  workflowId: string,
  validatorId: string,
  note: string
): DocumentWorkflow | null {
  const workflows = getWorkflows(spaceId);
  const workflow = workflows.find(w => w.id === workflowId);
  if (!workflow) return null;

  const validator = workflow.validators.find(v => v.id === validatorId);
  if (!validator) return null;

  validator.note = note;
  workflow.updatedAt = new Date().toISOString();
  saveWorkflows(spaceId, workflows);
  return workflow;
}

export function resendNotification(
  spaceId: string,
  workflowId: string,
  validatorId: string
): DocumentWorkflow | null {
  const workflows = getWorkflows(spaceId);
  const workflow = workflows.find(w => w.id === workflowId);
  if (!workflow) return null;

  const validator = workflow.validators.find(v => v.id === validatorId);
  if (!validator) return null;

  validator.notifiedAt = new Date().toISOString();
  workflow.updatedAt = new Date().toISOString();
  saveWorkflows(spaceId, workflows);
  
  // In a real app, this would trigger an email/notification
  console.log(`Notification resent to ${validator.userName}`);
  
  return workflow;
}

export function deleteWorkflow(spaceId: string, workflowId: string): boolean {
  const workflows = getWorkflows(spaceId);
  const filtered = workflows.filter(w => w.id !== workflowId);
  if (filtered.length === workflows.length) return false;
  saveWorkflows(spaceId, filtered);
  console.log('🗑️ [Workflow] Deleted workflow:', workflowId);
  return true;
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
