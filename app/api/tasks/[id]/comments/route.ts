import { withAuth, successResponse, errorResponse } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";
import { createCommentSchema } from "@/lib/validations";

// GET /api/tasks/:id/comments — Paginated comments (anyone involved in the task)
export const GET = withAuth(async (req: Request, { session, params }) => {
  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const skip = (page - 1) * limit;

  const task = await prisma.task.findUnique({
    where: { id },
    select: { assignedToId: true, assignedById: true },
  });

  if (!task) return errorResponse("Task not found", 404);

  const userId = session!.user.id;
  const userRole = session!.user.role;

  // Only assignee, assigner, or super admin can view comments
  if (
    userRole !== "SUPER_ADMIN" &&
    task.assignedToId !== userId &&
    task.assignedById !== userId
  ) {
    return errorResponse("Forbidden. You are not involved in this task.", 403);
  }

  const [comments, total] = await Promise.all([
    prisma.comment.findMany({
      where: { taskId: id },
      select: {
        id: true,
        content: true,
        createdAt: true,
        author: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
      orderBy: { createdAt: "asc" },
      skip,
      take: limit,
    }),
    prisma.comment.count({ where: { taskId: id } }),
  ]);

  return successResponse({ comments, total, page, limit });
});

// POST /api/tasks/:id/comments — Add a comment (immutable)
export const POST = withAuth(async (req: Request, { session, params }) => {
  const { id } = await params;
  const body = await req.json();
  const parsed = createCommentSchema.safeParse(body);

  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0].message, 400);
  }

  const taskExistence = await prisma.task.findUnique({
    where: { id },
    select: { assignedToId: true, assignedById: true },
  });

  if (!taskExistence) return errorResponse("Task not found", 404);

  const userId = session!.user.id;
  const userRole = session!.user.role;

  // Only assignee, assigner, or super admin can comment
  if (
    userRole !== "SUPER_ADMIN" &&
    taskExistence.assignedToId !== userId &&
    taskExistence.assignedById !== userId
  ) {
    return errorResponse("Forbidden. Only users involved in this task can comment.", 403);
  }

  const comment = await prisma.comment.create({
    data: {
      content: parsed.data.content,
      taskId: id,
      authorId: userId,
    },
    select: {
      id: true,
      content: true,
      createdAt: true,
      author: {
        select: { id: true, name: true, email: true, role: true },
      },
      task: {
        select: {
          title: true,
          assignedTo: { select: { id: true, name: true, email: true } },
          assignedBy: { select: { id: true, name: true, email: true } },
        },
      },
    },
  });

  // Background: Send notification email
  // We notify the other party involved in the task
  const taskInfo = (comment as any).task;
  const recipients: { name: string; email: string }[] = [];

  if (userId === taskInfo.assignedTo.id) {
    recipients.push(taskInfo.assignedBy);
  } else if (userId === taskInfo.assignedBy.id) {
    recipients.push(taskInfo.assignedTo);
  } else {
    // Super Admin or someone else: notify both
    recipients.push(taskInfo.assignedTo, taskInfo.assignedBy);
  }

  // Import mail utility here to avoid circular dependencies if any
  import("@/lib/mail").then(({ sendEmail }) => {
    recipients.forEach((recipient) => {
      sendEmail({
        to: recipient.email,
        subject: `New comment on task: ${taskInfo.title}`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
            <h2 style="color: #111827; margin-bottom: 16px;">New Comment Added</h2>
            <p style="color: #4b5563; font-size: 14px; line-height: 20px;">
              <strong>${comment.author.name}</strong> commented on <strong>${taskInfo.title}</strong>:
            </p>
            <div style="background-color: #f9fafb; padding: 16px; border-radius: 8px; margin: 16px 0; border-left: 4px solid #3b82f6;">
              <p style="margin: 0; font-size: 15px; color: #1f2937;">"${comment.content}"</p>
            </div>
            <a href="${process.env.NEXTAUTH_URL}/tasks/${id}" style="display: inline-block; background-color: #3b82f6; color: white; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: 600; font-size: 14px;">View Task</a>
            <p style="margin-top: 24px; color: #9ca3af; font-size: 12px;">
              This is an automated notification from TaskFlow.
            </p>
          </div>
        `,
      }).catch(err => console.error("Comment notification fail:", err));
    });
  });

  return successResponse(comment, "Comment added successfully", 201);
});
