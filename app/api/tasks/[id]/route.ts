import { withAuth, successResponse, errorResponse } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";
import { updateTaskSchema } from "@/lib/validations";
import { isTaskOverdue } from "@/utils/helpers";
import { Role, TaskStatus } from "@prisma/client";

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

// GET /api/tasks/:id — Anyone involved can view
export const GET = withAuth(async (req: Request, { session, params }) => {
  const { id } = await params;

  const task = await prisma.task.findUnique({
    where: { id },
    select: {
      ...taskSelect,
      comments: {
        select: {
          id: true,
          content: true,
          createdAt: true,
          author: {
            select: { id: true, name: true, email: true, role: true },
          },
        },
        orderBy: { createdAt: "asc" },
        take: 20,
      },
    },
  });

  if (!task) {
    return errorResponse("Task not found", 404);
  }

  // Resource ownership check
  const userId = session!.user.id;
  const userRole = session!.user.role;

  if (
    userRole === Role.EMPLOYEE &&
    task.assignedToId !== userId
  ) {
    return errorResponse("Forbidden. You can only view your own tasks.", 403);
  }

  if (
    userRole === Role.ADMIN &&
    task.assignedById !== userId
  ) {
    return errorResponse("Forbidden. You can only view tasks you assigned.", 403);
  }

  return successResponse({
    ...task,
    isOverdue: isTaskOverdue(task.dueDate, task.status),
  });
});

// PATCH /api/tasks/:id — Update task fields (role-dependent)
export const PATCH = withAuth(async (req: Request, { session, params }) => {
  const { id } = await params;
  const body = await req.json();
  const parsed = updateTaskSchema.safeParse(body);

  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0].message, 400);
  }

  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) return errorResponse("Task not found", 404);

  const userId = session!.user.id;
  const userRole = session!.user.role;

  // Role-based field restrictions
  if (userRole === Role.EMPLOYEE) {
    // Employee can only update status within allowed transitions
    const allowedStatuses: TaskStatus[] = [TaskStatus.IN_PROGRESS];
    if (parsed.data.status && !allowedStatuses.includes(parsed.data.status)) {
      return errorResponse("Employees can only mark tasks as In Progress via this endpoint. Use /submit for submission.", 403);
    }
    if (task.assignedToId !== userId) {
      return errorResponse("You can only update your own tasks.", 403);
    }
  }

  if (userRole === Role.ADMIN && task.assignedById !== userId) {
    return errorResponse("You can only update tasks you assigned.", 403);
  }

  const updated = await prisma.task.update({
    where: { id },
    data: {
      ...parsed.data,
      ...(parsed.data.dueDate ? { dueDate: new Date(parsed.data.dueDate) } : {}),
    },
    select: {
      ...taskSelect,
      assignedTo: { select: { id: true, name: true, email: true } },
    }
  });

  // Background: Send notification if status changed to APPROVED or REJECTED
  if (parsed.data.status === TaskStatus.APPROVED || parsed.data.status === TaskStatus.REJECTED) {
    import("@/lib/email").then(({ sendTaskNotificationEmail }) => {
      sendTaskNotificationEmail({
        to: updated.assignedTo.email,
        recipientName: updated.assignedTo.name,
        taskTitle: updated.title,
        taskId: updated.id,
        action: parsed.data.status === TaskStatus.APPROVED ? "approved" : "rejected",
      }).catch(err => console.error("Review notification fail:", err));
    });
  }

  return successResponse(updated, "Task updated successfully");
});

// DELETE /api/tasks/:id — Super Admin only
export const DELETE = withAuth(async (req: Request, { params }) => {
  const { id } = await params;

  const task = await prisma.task.findUnique({ where: { id } });
  if (!task) return errorResponse("Task not found", 404);

  await prisma.task.delete({ where: { id } });

  return successResponse(null, "Task deleted successfully");
}, [Role.SUPER_ADMIN]);
