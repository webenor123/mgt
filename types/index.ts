import { Role, TaskStatus, Priority } from "@prisma/client";

// Extend NextAuth types
declare module "next-auth" {
  interface User {
    id: string;
    role: Role;
    mustChangePassword: boolean;
  }

  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      role: Role;
      mustChangePassword: boolean;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
    mustChangePassword: boolean;
  }
}

// ==================== API Response Types ====================

export interface ApiSuccess<T = unknown> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiError {
  success: false;
  error: string;
  statusCode: number;
}

export type ApiResponse<T = unknown> = ApiSuccess<T> | ApiError;

// ==================== User Types ====================

export interface UserPublic {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  createdBy?: string;
}

// ==================== Task Types ====================

export interface TaskWithRelations {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  status: TaskStatus;
  assignedToId: string;
  assignedById: string;
  assignDate: string;
  dueDate: string;
  submittedDate?: string;
  isLate: boolean;
  completionNotes?: string;
  fileUrl?: string;
  createdAt: string;
  updatedAt: string;
  assignedTo: UserPublic;
  assignedBy: UserPublic;
  isOverdue: boolean; // computed field
}

// ==================== Comment Types ====================

export interface CommentWithAuthor {
  id: string;
  content: string;
  taskId: string;
  authorId: string;
  createdAt: string;
  author: {
    id: string;
    name: string;
    email: string;
    role: Role;
  };
}

// ==================== Dashboard Types ====================

export interface SuperAdminDashboardStats {
  totalTasks: number;
  pending: number;
  inProgress: number;
  submitted: number;
  approved: number;
  rejected: number;
  overdue: number;
  lateSubmissions: number;
}

export interface AdminDashboardStats {
  myAssignedTasks: number;
  pending: number;
  inProgress: number;
  submitted: number;
  approved: number;
  overdue: number;
  lateSubmissions: number;
}

export interface EmployeeDashboardStats {
  myTasks: number;
  pending: number;
  inProgress: number;
  submitted: number;
  approved: number;
  overdue: number;
  dueToday: number;
}

// ==================== Query Params ====================

export interface TaskFilters {
  status?: TaskStatus;
  priority?: Priority;
  assignedTo?: string;
  assignedBy?: string;
  isLate?: boolean;
  page?: number;
  limit?: number;
}
