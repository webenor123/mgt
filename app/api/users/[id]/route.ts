import { withAuth, successResponse, errorResponse } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";
import { updateUserSchema } from "@/lib/validations";
import { Role } from "@prisma/client";

export const GET = withAuth(async (req: Request, { session, params }) => {
  const { id } = await params;

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      mustChangePassword: true,
      createdAt: true,
      createdBy: true,
    },
  });

  if (!user) {
    return errorResponse("User not found", 404);
  }

  // Admin can only view their own employees
  if (session!.user.role === Role.ADMIN) {
    if (user.createdBy !== session!.user.id && user.id !== session!.user.id) {
      return errorResponse("Forbidden", 403);
    }
  }

  return successResponse(user);
}, [Role.SUPER_ADMIN, Role.ADMIN]);

import bcrypt from "bcryptjs";

export const PATCH = withAuth(async (req: Request, { session, params }) => {
  const { id } = await params;
  const body = await req.json();
  const parsed = updateUserSchema.safeParse(body);

  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0].message, 400);
  }

  const existingUser = await prisma.user.findUnique({ where: { id } });
  if (!existingUser) {
    return errorResponse("User not found", 404);
  }

  // Admin can only update employees they created
  if (session!.user.role === Role.ADMIN) {
    if (existingUser.role !== Role.EMPLOYEE || existingUser.createdBy !== session!.user.id) {
       // Allow admins to update themselves? 
       if (existingUser.id !== session!.user.id) {
          return errorResponse("You can only manage employees you created", 403);
       }
    }
    // Admin cannot change their own isActive status via this path
    if (existingUser.id === session!.user.id && parsed.data.isActive === false) {
        return errorResponse("Unauthorized self-deactivation", 403);
    }
  }

  // Prepare data for update
  const updateData: any = { ...parsed.data };
  
  if (updateData.password) {
    updateData.password = await bcrypt.hash(updateData.password, 12);
    // When an admin manually sets a password, we can optionally clear the force-change flag
    // but here we keep the schema-driven value if any. 
  }

  // Prevent deactivating Super Admins
  if (existingUser.role === Role.SUPER_ADMIN && updateData.isActive === false) {
    return errorResponse("Cannot deactivate a Super Admin account", 403);
  }

  const updated = await prisma.user.update({
    where: { id },
    data: updateData,
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      updatedAt: true,
    },
  });

  return successResponse(updated, "User updated successfully");
}, [Role.SUPER_ADMIN, Role.ADMIN]);

export const DELETE = withAuth(async (req: Request, { params }) => {
  const { id } = await params;

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) {
    return errorResponse("User not found", 404);
  }

  if (user.role === Role.SUPER_ADMIN) {
    return errorResponse("Cannot delete a Super Admin account", 403);
  }

  try {
    await prisma.$transaction(async (tx) => {
      // Find projects created by user
      const projects = await tx.project.findMany({ where: { createdById: id }, select: { id: true } });
      const projectIds = projects.map(p => p.id);

      // We need to delete tasks that rely on this user
      const tasks = await tx.task.findMany({
        where: {
          OR: [
            { assignedById: id },
            { assignedToId: id },
            ...(projectIds.length > 0 ? [{ projectId: { in: projectIds } }] : [])
          ]
        },
        select: { id: true }
      });
      const taskIds = tasks.map(t => t.id);

      // Delete all comments of these tasks OR made by this user
      if (taskIds.length > 0) {
        await tx.comment.deleteMany({
          where: { OR: [{ taskId: { in: taskIds } }, { authorId: id }] }
        });
        await tx.task.deleteMany({ where: { id: { in: taskIds } } });
      } else {
        await tx.comment.deleteMany({ where: { authorId: id } });
      }

      // Delete projects
      if (projectIds.length > 0) {
        await tx.project.deleteMany({ where: { id: { in: projectIds } } });
      }

      // Finally, delete the user
      await tx.user.delete({ where: { id } });
    });

    return successResponse(null, "User and associated data deleted successfully");
  } catch (err: any) {
    console.error("Hard delete failed:", err);
    return errorResponse("Failed to delete user due to a database constraint. Try deactivating them instead.", 500);
  }
}, [Role.SUPER_ADMIN]);
