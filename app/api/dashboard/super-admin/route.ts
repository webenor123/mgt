import { withAuth, successResponse } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";
import { Role, TaskStatus } from "@prisma/client";

// GET /api/dashboard/super-admin
export const GET = withAuth(async () => {
  const now = new Date();

  const [
    totalTasks,
    pending,
    inProgress,
    submitted,
    approved,
    rejected,
    lateSubmissions,
    overdueCount,
    recentActivity,
    adminList,
  ] = await Promise.all([
    prisma.task.count(),
    prisma.task.count({ where: { status: TaskStatus.PENDING } }),
    prisma.task.count({ where: { status: TaskStatus.IN_PROGRESS } }),
    prisma.task.count({ where: { status: TaskStatus.SUBMITTED } }),
    prisma.task.count({ where: { status: TaskStatus.APPROVED } }),
    prisma.task.count({ where: { status: TaskStatus.REJECTED } }),
    prisma.task.count({ where: { isLate: true } }),
    prisma.task.count({
      where: {
        dueDate: { lt: now },
        status: { notIn: [TaskStatus.SUBMITTED, TaskStatus.APPROVED, TaskStatus.REJECTED] },
      },
    }),
    prisma.task.findMany({
      select: {
        id: true,
        title: true,
        status: true,
        updatedAt: true,
        assignedTo: { select: { name: true } },
        assignedBy: { select: { name: true } },
      },
      orderBy: { updatedAt: "desc" },
      take: 10,
    }),
    prisma.user.findMany({
      where: { role: Role.ADMIN, isActive: true },
      select: {
        id: true,
        name: true,
        email: true,
        _count: {
          select: {
            createdTasks: {
              where: {
                status: { notIn: [TaskStatus.APPROVED, TaskStatus.REJECTED] },
              },
            },
          },
        },
      },
    }),
  ]);

  return successResponse({
    stats: {
      totalTasks,
      pending,
      inProgress,
      submitted,
      approved,
      rejected,
      overdue: overdueCount,
      lateSubmissions,
    },
    adminList: adminList.map((admin) => ({
      id: admin.id,
      name: admin.name,
      email: admin.email,
      activeTaskCount: admin._count.createdTasks,
    })),
    recentActivity,
  });
}, [Role.SUPER_ADMIN]);
