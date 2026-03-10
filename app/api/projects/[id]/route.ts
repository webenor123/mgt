import { prisma } from "@/lib/db";
import { withAuth, successResponse, errorResponse } from "@/lib/api-helpers";
import { Role } from "@prisma/client";
import { z } from "zod";

const updateProjectSchema = z.object({
  name: z.string().min(3, "Project name must be at least 3 characters").max(100).optional(),
  description: z.string().optional().or(z.literal("")),
  status: z
    .enum(["PLANNING", "ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"])
    .optional(),
});

// PATCH /api/projects/[id] — Update a project (Admin/Super Admin only)
export const PATCH = withAuth(
  async (req: Request, { session, params }) => {
    const { id } = await (params as Promise<{ id: string }>);
    const body = await req.json();
    const parsed = updateProjectSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(parsed.error.issues[0].message, 400);
    }

    const existing = await prisma.project.findUnique({ where: { id } });
    if (!existing) return errorResponse("Project not found", 404);

    const updated = await prisma.project.update({
      where: { id },
      data: parsed.data,
    });

    return successResponse(updated, "Project updated successfully");
  },
  [Role.SUPER_ADMIN, Role.ADMIN]
);

// DELETE /api/projects/[id] — Delete a project (Admin/Super Admin only)
export const DELETE = withAuth(
  async (req: Request, { session, params }) => {
    const { id } = await (params as Promise<{ id: string }>);

    const existing = await prisma.project.findUnique({ where: { id } });
    if (!existing) return errorResponse("Project not found", 404);

    await prisma.project.delete({ where: { id } });

    return successResponse(null, "Project deleted successfully");
  },
  [Role.SUPER_ADMIN, Role.ADMIN]
);
