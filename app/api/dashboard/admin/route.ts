import { withAuth, successResponse } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";
import { Role, TaskStatus } from "@prisma/client";

// GET /api/dashboard/admin
export const GET = withAuth(async (req: Request, { session }) => {
  const adminId = session!.user.id;
  const now = new Date();

  const baseWhere = { assignedById: adminId };

  const [
    myAssignedTasks,
    pending,
    inProgress,
    submitted,
    approved,
    lateSubmissions,
    overdueCount,
    myEmployees,
    urgentTasks,
  ] = await Promise.all([
    prisma.task.count({ where: baseWhere }),
    prisma.task.count({ where: { ...baseWhere, status: TaskStatus.PENDING } }),
    prisma.task.count({ where: { ...baseWhere, status: TaskStatus.IN_PROGRESS } }),
    prisma.task.count({ where: { ...baseWhere, status: TaskStatus.SUBMITTED } }),
    prisma.task.count({ where: { ...baseWhere, status: TaskStatus.APPROVED } }),
    prisma.task.count({ where: { ...baseWhere, isLate: true } }),
    prisma.task.count({
      where: {
        ...baseWhere,
        dueDate: { lt: now },
        status: { notIn: [TaskStatus.SUBMITTED, TaskStatus.APPROVED, TaskStatus.REJECTED] },
      },
    }),
    prisma.user.findMany({
      where: { role: Role.EMPLOYEE, createdBy: adminId, isActive: true },
      select: {
        id: true,
        name: true,
        email: true,
        assignedTasks: {
          where: { assignedById: adminId },
          select: { status: true },
        },
      },
    }),
    // Tasks needing attention (submitted awaiting review)
    prisma.task.findMany({
      where: { ...baseWhere, status: TaskStatus.SUBMITTED },
      select: {
        id: true,
        title: true,
        priority: true,
        dueDate: true,
        submittedDate: true,
        isLate: true,
        assignedTo: { select: { name: true } },
      },
      orderBy: { submittedDate: "asc" },
      take: 10,
    }),
  ]);

  // Employee-wise task breakdown
  const employeeTaskTable = myEmployees.map((emp) => ({
    id: emp.id,
    name: emp.name,
    email: emp.email,
    pending: emp.assignedTasks.filter((t) => t.status === TaskStatus.PENDING).length,
    inProgress: emp.assignedTasks.filter((t) => t.status === TaskStatus.IN_PROGRESS).length,
    submitted: emp.assignedTasks.filter((t) => t.status === TaskStatus.SUBMITTED).length,
    approved: emp.assignedTasks.filter((t) => t.status === TaskStatus.APPROVED).length,
    total: emp.assignedTasks.length,
  }));

  return successResponse({
    stats: {
      myAssignedTasks,
      pending,
      inProgress,
      submitted,
      approved,
      overdue: overdueCount,
      lateSubmissions,
    },
    employeeTaskTable,
    pendingReviewTasks: urgentTasks,
  });
}, [Role.ADMIN]);
