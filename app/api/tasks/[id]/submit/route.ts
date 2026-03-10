import { withAuth, successResponse, errorResponse } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";
import { submitTaskSchema } from "@/lib/validations";
import { sendTaskNotificationEmail } from "@/lib/email";
import { Role, TaskStatus } from "@prisma/client";

// POST /api/tasks/:id/submit — Employee submits their task
export const POST = withAuth(async (req: Request, { session, params }) => {
  const { id } = await params;
  const body = await req.json();
  const parsed = submitTaskSchema.safeParse(body);

  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0].message, 400);
  }

  const task = await prisma.task.findUnique({
    where: { id },
    include: {
      assignedBy: { select: { id: true, name: true, email: true } },
    },
  });

  if (!task) return errorResponse("Task not found", 404);

  // Only the assigned employee can submit
  if (task.assignedToId !== session!.user.id) {
    return errorResponse("You can only submit your own tasks.", 403);
  }

  // Only pending or in-progress tasks can be submitted (or rejected tasks for re-submission)
  const submittableStatuses: TaskStatus[] = [
    TaskStatus.PENDING,
    TaskStatus.IN_PROGRESS,
    TaskStatus.REJECTED,
  ];

  if (!submittableStatuses.includes(task.status)) {
    return errorResponse(
      `Cannot submit a task with status: ${task.status}. Only Pending, In Progress, or Rejected tasks can be submitted.`,
      400
    );
  }

  const submittedDate = new Date(); // UTC
  const isLate = submittedDate > task.dueDate;

  const updated = await prisma.task.update({
    where: { id },
    data: {
      status: TaskStatus.SUBMITTED,
      submittedDate,
      isLate,
      completionNotes: parsed.data.completionNotes,
      fileUrl: parsed.data.fileUrl || null,
    },
    select: {
      id: true,
      title: true,
      status: true,
      submittedDate: true,
      isLate: true,
      completionNotes: true,
      fileUrl: true,
    },
  });

  // Notify the assigning Admin
  sendTaskNotificationEmail({
    to: task.assignedBy.email,
    recipientName: task.assignedBy.name,
    employeeName: session!.user.name as string,
    taskTitle: task.title,
    taskId: task.id,
    action: "submitted",
  }).catch((err) => console.error("[Email] Submission notification failed:", err));

  return successResponse(
    updated,
    isLate ? "Task submitted successfully (marked as LATE submission)" : "Task submitted successfully"
  );
}, [Role.EMPLOYEE]);
