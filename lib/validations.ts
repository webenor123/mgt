import { z } from "zod";
import { Role, Priority, TaskStatus } from "@prisma/client";

// ==================== Auth Schemas ====================

export const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z.string().min(1, "New password is required"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

// ==================== User Schemas ====================

export const createUserSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().email("Please enter a valid email address").toLowerCase(),
  role: z.nativeEnum(Role),
  password: z.string().optional(),
});

export const updateUserSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(1, "Password cannot be empty").optional(),
  mustChangePassword: z.boolean().optional(),
});

// ==================== Project Schemas ====================

export const createProjectSchema = z.object({
  name: z.string().min(3, "Project name must be at least 3 characters").max(100),
  description: z.string().optional().or(z.literal("")),
  status: z.enum(["PLANNING", "ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"]).default("ACTIVE"),
});

export const createTaskSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(255),
  description: z.string().optional().or(z.literal("")),
  assignedToId: z.string().uuid("Invalid user ID"),
  projectId: z.string().uuid("Invalid project ID").optional().or(z.literal("")), // Added project support
  priority: z.nativeEnum(Priority),
  dueDate: z.string().refine((date) => {
    // Accept both "YYYY-MM-DD" (date picker) and "YYYY-MM-DDTHH:mm" (datetime-local picker)
    const d = new Date(date);
    if (isNaN(d.getTime())) return false;
    // For date-only strings, compare at day granularity; for datetime, allow any future moment
    const isDateOnly = /^\d{4}-\d{2}-\d{2}$/.test(date);
    if (isDateOnly) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return d >= today;
    }
    // datetime-local: must be at least now (with 1-min tolerance)
    return d.getTime() >= Date.now() - 60_000;
  }, "Due date & time must be now or in the future"),
});

export const updateTaskSchema = z.object({
  title: z.string().min(3).max(255).optional(),
  description: z.string().optional().or(z.literal("")),
  priority: z.nativeEnum(Priority).optional(),
  dueDate: z.string().optional(),
  status: z.nativeEnum(TaskStatus).optional(),
});

export const submitTaskSchema = z.object({
  completionNotes: z
    .string()
    .min(10, "Please provide at least 10 characters of completion notes"),
  fileUrl: z.string().url("Invalid file URL").optional().or(z.literal("")),
});

export const reviewTaskSchema = z.object({
  action: z.enum(["APPROVE", "REJECT"]),
  reason: z.string().optional(), // required when rejecting
}).refine(
  (data) => {
    if (data.action === "REJECT" && (!data.reason || data.reason.trim().length < 5)) {
      return false;
    }
    return true;
  },
  {
    message: "Please provide a reason for rejection (at least 5 characters)",
    path: ["reason"],
  }
);

// ==================== Comment Schemas ====================

export const createCommentSchema = z.object({
  content: z
    .string()
    .min(1, "Comment cannot be empty")
    .max(2000, "Comment cannot exceed 2000 characters"),
});

// ==================== File Upload Schema ====================

export const fileUploadSchema = z.object({
  fileName: z.string().min(1, "File name is required"),
  fileType: z.string().refine((val) => [
    "application/pdf",
    "image/png",
    "image/jpeg",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ].includes(val), {
    message: "Allowed file types: PDF, PNG, JPEG, DOCX",
  }),
  fileSize: z.number().max(10 * 1024 * 1024, "File must be under 10MB"),
});

// ==================== Inferred Types ====================

export type LoginInput = z.infer<typeof loginSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type SubmitTaskInput = z.infer<typeof submitTaskSchema>;
export type ReviewTaskInput = z.infer<typeof reviewTaskSchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type FileUploadInput = z.infer<typeof fileUploadSchema>;
