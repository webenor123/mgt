import { withAuth, successResponse, errorResponse } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";
import { createTaskSchema } from "@/lib/validations";
import { sendTaskNotificationEmail } from "@/lib/email";
import { isTaskOverdue } from "@/utils/helpers";
import { Role, TaskStatus, Priority } from "@prisma/client";
import { format } from "date-fns";

const taskSelect = {
  id: true,
  title: true,
  description: true,
  priority: true,
  status: true,
  assignedToId: true,
  assignedById: true,
  assignDate: true,
  dueDate: true,
  submittedDate: true,
  isLate: true,
  completionNotes: true,
  fileUrl: true,
  createdAt: true,
  updatedAt: true,
  assignedTo: {
    select: { id: true, name: true, email: true, role: true },
  },
  assignedBy: {
    select: { id: true, name: true, email: true, role: true },
  },
};

// GET /api/tasks — Filtered by role
export const GET = withAuth(async (req: Request, { session }) => {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") as TaskStatus | null;
  const priority = searchParams.get("priority") as Priority | null;
  const assignedTo = searchParams.get("assignedTo");
  const isLate = searchParams.get("isLate");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};

  // Role-based filtering
  if (session!.user.role === Role.EMPLOYEE) {
    // Employee sees tasks assigned TO them OR assigned BY them
    where.OR = [
      { assignedToId: session!.user.id },
      { assignedById: session!.user.id }
    ];
  } else if (session!.user.role === Role.ADMIN) {
    where.assignedById = session!.user.id;
    if (assignedTo) where.assignedToId = assignedTo;
  }
  // SUPER_ADMIN sees all tasks — no base filter

  if (status) where.status = status;
  if (priority) where.priority = priority;
  if (isLate === "true") where.isLate = true;

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({
      where,
      select: taskSelect,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.task.count({ where }),
  ]);

  // Compute overdue flag on the fly
  const enrichedTasks = tasks.map((task) => ({
    ...task,
    isOverdue: isTaskOverdue(task.dueDate, task.status),
  }));

  return successResponse({ tasks: enrichedTasks, total, page, limit });
});

// POST /api/tasks — Create and assign task (Super Admin / Admin only)
export const POST = withAuth(async (req: Request, { session }) => {
  const body = await req.json();
  const parsed = createTaskSchema.safeParse(body);

  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0].message, 400);
  }

  const { title, description, assignedToId, projectId, priority, dueDate } = parsed.data;

  // Verify assignee exists and is an active EMPLOYEE
  const assignee = await prisma.user.findUnique({
    where: { id: assignedToId },
  });

  if (!assignee) {
    return errorResponse("Assigned employee not found", 404);
  }

  if (!assignee.isActive) {
    return errorResponse("Cannot assign tasks to deactivated users", 400);
  }

  if (assignee.role !== Role.EMPLOYEE) {
    return errorResponse("Tasks can only be assigned to Employees", 400);
  }

  // Admin can now assign to any employees system-wide in high-fidelity mode
  if (session!.user.role === Role.ADMIN && assignee.role !== Role.EMPLOYEE) {
    return errorResponse("Admins can only assign tasks to Employees", 403);
  }
  
  // Peer-to-peer assignment enabled across teams
  if (session!.user.role === Role.EMPLOYEE && assignee.role !== Role.EMPLOYEE) {
    return errorResponse("You can only assign missions to peer employees", 403);
  }

  const task = await prisma.task.create({
    data: {
      title,
      description: description || "",
      assignedToId,
      assignedById: session!.user.id as string,
      projectId: projectId || null,
      priority,
      dueDate: new Date(dueDate),
    },
    select: taskSelect,
  });

  // Send notification email (non-blocking)
  sendTaskNotificationEmail({
    to: assignee.email,
    recipientName: assignee.name,
    taskTitle: title,
    taskId: task.id,
    assigner: (session!.user.name as string) || "Administrator",
    dueDate: format(new Date(dueDate), "dd MMM yyyy"),
    action: "assigned",
  }).catch((err) => console.error("[Email] Task assignment notification failed:", err));

  return successResponse(task, "Task created and assigned successfully", 201);
}, [Role.SUPER_ADMIN, Role.ADMIN, Role.EMPLOYEE]);
