import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createUserSchema } from "@/lib/validations";
import { withAuth, successResponse, errorResponse } from "@/lib/api-helpers";
import { generateTemporaryPassword } from "@/utils/helpers";
import { sendWelcomeEmail } from "@/lib/email";
import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";

// GET /api/users — Super Admin sees all users; Admin sees their own employees
export const GET = withAuth(async (req: Request, { session }) => {
  const { searchParams } = new URL(req.url);
  const role = searchParams.get("role");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};

  if (session!.user.role === Role.SUPER_ADMIN) {
    // Super Admin sees everyone; optionally filter by role
    if (role) where.role = role;
  } else if (session!.user.role === Role.ADMIN) {
    // Admin sees only employees they created
    where.role = Role.EMPLOYEE;
    where.createdBy = session!.user.id;
  } else if (session!.user.role === Role.EMPLOYEE) {
    // Employee can see all peer employees to assign/receive tasks
    where.role = Role.EMPLOYEE;
    where.id = { not: session!.user.id };
  }

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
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
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.user.count({ where }),
  ]);

  return successResponse({ users, total, page, limit });
}, [Role.SUPER_ADMIN, Role.ADMIN, Role.EMPLOYEE]);

// POST /api/users — Create a new Admin or Employee
export const POST = withAuth(async (req: Request, { session }) => {
  const body = await req.json();
  const parsed = createUserSchema.safeParse(body);

  if (!parsed.success) {
    return errorResponse(parsed.error.issues[0].message, 400);
  }

  const { name, email, role, password: customPassword } = parsed.data;

  // Admin can only create EMPLOYEE, not ADMIN
  if (session!.user.role === Role.ADMIN && role !== Role.EMPLOYEE) {
    return errorResponse("Admins can only create Employee accounts", 403);
  }

  // Check if email already exists
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    return errorResponse("A user with this email already exists", 409);
  }

  // Use custom password if provided by SUPER_ADMIN, otherwise generate one
  const passwordToUse = (session!.user.role === Role.SUPER_ADMIN && customPassword) 
    ? customPassword 
    : generateTemporaryPassword();
    
  const hashedPassword = await bcrypt.hash(passwordToUse, 12);

  // Create user
  const user = await prisma.user.create({
    data: {
      name,
      email,
      password: hashedPassword,
      role,
      createdBy: session!.user.id,
      mustChangePassword: true,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      mustChangePassword: true,
      createdAt: true,
    },
  });

  // Send welcome email (non-blocking)
  sendWelcomeEmail({
    to: email,
    name,
    email,
    temporaryPassword: passwordToUse,
    role,
  }).catch((err) => console.error("[Email] Failed to send welcome email:", err));

  return successResponse(
    { ...user, password: passwordToUse },
    `${role} account created successfully. Credentials sent to ${email}.`,
    201
  );
}, [Role.SUPER_ADMIN, Role.ADMIN]);
