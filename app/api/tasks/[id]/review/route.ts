import { withAuth, successResponse, errorResponse } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";
import { reviewTaskSchema } from "@/lib/validations";
import { sendTaskNotificationEmail } from "@/lib/email";
import { Role, TaskStatus } from "@prisma/client";

// PATCH /api/tasks/:id/review — Admin / Super Admin approves or rejects
export const PATCH = withAuth(async (req: Request, { session, params }) => {
  const { id } = await params;
  const body = await req.json();
  const parsed = reviewTaskSchema.safeParse(body);

  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0].message, 400);
  }

  const task = await prisma.task.findUnique({
    where: { id },
    include: {
      assignedTo: { select: { id: true, name: true, email: true } },
    },
  });

  if (!task) return errorResponse("Task not found", 404);

  // Only Admin who assigned the task or Super Admin can review
  if (
    session!.user.role === Role.ADMIN &&
    task.assignedById !== session!.user.id
  ) {
    return errorResponse("You can only review tasks you assigned.", 403);
  }

  // Task must be in SUBMITTED state to be reviewed
  if (task.status !== TaskStatus.SUBMITTED) {
    return errorResponse(
      `Cannot review a task with status: ${task.status}. Only Submitted tasks can be approved or rejected.`,
      400
    );
  }

  const newStatus =
    parsed.data.action === "APPROVE" ? TaskStatus.APPROVED : TaskStatus.REJECTED;

  const updated = await prisma.task.update({
    where: { id },
    data: { status: newStatus },
    select: {
      id: true,
      title: true,
      status: true,
      updatedAt: true,
    },
  });

  // Notify the employee
  sendTaskNotificationEmail({
    to: task.assignedTo.email,
    recipientName: task.assignedTo.name,
    taskTitle: task.title,
    taskId: task.id,
    action: parsed.data.action === "APPROVE" ? "approved" : "rejected",
    reason: parsed.data.reason,
  }).catch((err) => console.error("[Email] Review notification failed:", err));

  return successResponse(
    updated,
    `Task ${parsed.data.action === "APPROVE" ? "approved" : "rejected"} successfully`
  );
}, [Role.SUPER_ADMIN, Role.ADMIN]);
