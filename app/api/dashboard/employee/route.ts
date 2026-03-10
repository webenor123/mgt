import { withAuth, successResponse } from "@/lib/api-helpers";
import { prisma } from "@/lib/db";
import { Role, TaskStatus } from "@prisma/client";
import { startOfDay, endOfDay } from "date-fns";

// GET /api/dashboard/employee
export const GET = withAuth(async (req: Request, { session }) => {
  const employeeId = session!.user.id;
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  const baseWhere = { assignedToId: employeeId };

  const [
    myTasks,
    pending,
    inProgress,
    submitted,
    approved,
    overdueCount,
    dueTodayCount,
    recentTasks,
    overdueTasks,
    dueTodayTasks,
  ] = await Promise.all([
    prisma.task.count({ where: baseWhere }),
    prisma.task.count({ where: { ...baseWhere, status: TaskStatus.PENDING } }),
    prisma.task.count({ where: { ...baseWhere, status: TaskStatus.IN_PROGRESS } }),
    prisma.task.count({ where: { ...baseWhere, status: TaskStatus.SUBMITTED } }),
    prisma.task.count({ where: { ...baseWhere, status: TaskStatus.APPROVED } }),
    // Overdue: past due date and not in terminal state
    prisma.task.count({
      where: {
        ...baseWhere,
        dueDate: { lt: now },
        status: { notIn: [TaskStatus.SUBMITTED, TaskStatus.APPROVED, TaskStatus.REJECTED] },
      },
    }),
    // Due Today
    prisma.task.count({
      where: {
        ...baseWhere,
        dueDate: { gte: todayStart, lte: todayEnd },
        status: { notIn: [TaskStatus.SUBMITTED, TaskStatus.APPROVED, TaskStatus.REJECTED] },
      },
    }),
    // Active tasks for list view
    prisma.task.findMany({
      where: {
        ...baseWhere,
        status: { in: [TaskStatus.PENDING, TaskStatus.IN_PROGRESS] },
      },
      select: {
        id: true,
        title: true,
        priority: true,
        status: true,
        dueDate: true,
        isLate: true,
        assignedBy: { select: { name: true } },
      },
      orderBy: { dueDate: "asc" },
      take: 10,
    }),
    // Overdue task list
    prisma.task.findMany({
      where: {
        ...baseWhere,
        dueDate: { lt: now },
        status: { notIn: [TaskStatus.SUBMITTED, TaskStatus.APPROVED, TaskStatus.REJECTED] },
      },
      select: {
        id: true,
        title: true,
        priority: true,
        status: true,
        dueDate: true,
        assignedBy: { select: { name: true } },
      },
      orderBy: { dueDate: "asc" },
      take: 5,
    }),
    // Due today list
    prisma.task.findMany({
      where: {
        ...baseWhere,
        dueDate: { gte: todayStart, lte: todayEnd },
        status: { notIn: [TaskStatus.SUBMITTED, TaskStatus.APPROVED, TaskStatus.REJECTED] },
      },
      select: {
        id: true,
        title: true,
        priority: true,
        status: true,
        dueDate: true,
        assignedBy: { select: { name: true } },
      },
    }),
  ]);

  return successResponse({
    stats: {
      myTasks,
      pending,
      inProgress,
      submitted,
      approved,
      overdue: overdueCount,
      dueToday: dueTodayCount,
    },
    recentTasks,
    overdueTasks,
    dueTodayTasks,
  });
}, [Role.EMPLOYEE]);
