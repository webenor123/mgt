import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createProjectSchema } from "@/lib/validations";
import { withAuth, successResponse, errorResponse } from "@/lib/api-helpers";
import { Role } from "@prisma/client";

// GET /api/projects — List all active projects
export const GET = withAuth(async (req: Request, { session }) => {
  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");

  const where: any = {};
  if (status) {
    where.status = status;
  }

  const projects = await prisma.project.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
        _count: {
            select: { tasks: true }
        }
    }
  });

  return successResponse({ projects });
}, [Role.SUPER_ADMIN, Role.ADMIN, Role.EMPLOYEE]);

// POST /api/projects — Create a new project (Admin/Super Admin only)
export const POST = withAuth(async (req: Request, { session }) => {
  const body = await req.json();
  const parsed = createProjectSchema.safeParse(body);

  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0].message, 400);
  }

  const { name, description, status } = parsed.data;

  const project = await prisma.project.create({
    data: {
      name,
      description: description || "",
      status: status as any,
      createdById: session!.user.id as string,
    },
  });

  return successResponse(project, "Project created successfully", 201);
}, [Role.SUPER_ADMIN, Role.ADMIN]);
