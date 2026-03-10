import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { Role, TaskStatus } from "@prisma/client";
import { StatsCard } from "@/components/ui/stats-card";
import { StatusBadge, PriorityBadge, OverdueBadge } from "@/components/ui/badges";
import { format, startOfDay, endOfDay, formatDistanceToNow } from "date-fns";
import Link from "next/link";
import { TaskCalendar } from "@/components/dashboard/task-calendar";

export const metadata = { title: "My Dashboard — TaskFlow" };

export default async function EmployeeDashboardPage() {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== Role.EMPLOYEE) redirect("/login");

    const employeeId = session.user.id;
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);
    const baseWhere = { assignedToId: employeeId };

    const [myTasks, pending, inProgress, submitted, approved, overdueCount, dueTodayCount, activeTasks, overdueTasks, dueTodayTasks] =
        await Promise.all([
            prisma.task.count({ where: baseWhere }),
            prisma.task.count({ where: { ...baseWhere, status: TaskStatus.PENDING } }),
            prisma.task.count({ where: { ...baseWhere, status: TaskStatus.IN_PROGRESS } }),
            prisma.task.count({ where: { ...baseWhere, status: TaskStatus.SUBMITTED } }),
            prisma.task.count({ where: { ...baseWhere, status: TaskStatus.APPROVED } }),
            prisma.task.count({
                where: {
                    ...baseWhere,
                    dueDate: { lt: now },
                    status: { notIn: [TaskStatus.SUBMITTED, TaskStatus.APPROVED, TaskStatus.REJECTED] },
                },
            }),
            prisma.task.count({
                where: {
                    ...baseWhere,
                    dueDate: { gte: todayStart, lte: todayEnd },
                    status: { notIn: [TaskStatus.SUBMITTED, TaskStatus.APPROVED, TaskStatus.REJECTED] },
                },
            }),
            prisma.task.findMany({
                where: { ...baseWhere, status: { in: [TaskStatus.PENDING, TaskStatus.IN_PROGRESS] } },
                select: {
                    id: true, title: true, priority: true, status: true, dueDate: true, isLate: true,
                    assignedBy: { select: { name: true } },
                    createdAt: true, assignDate: true,
                },
                orderBy: { dueDate: "asc" },
                take: 8,
            }),
            prisma.task.findMany({
                where: { ...baseWhere, dueDate: { lt: now }, status: { notIn: [TaskStatus.SUBMITTED, TaskStatus.APPROVED, TaskStatus.REJECTED] } },
                select: {
                    id: true, title: true, priority: true, status: true, dueDate: true,
                    assignedBy: { select: { name: true } },
                    createdAt: true, assignDate: true,
                },
                orderBy: { dueDate: "asc" },
                take: 5,
            }),
            prisma.task.findMany({
                where: { ...baseWhere, dueDate: { gte: todayStart, lte: todayEnd }, status: { notIn: [TaskStatus.SUBMITTED, TaskStatus.APPROVED, TaskStatus.REJECTED] } },
                select: {
                    id: true, title: true, priority: true, status: true, dueDate: true,
                    assignedBy: { select: { name: true } },
                    createdAt: true, assignDate: true,
                },
            }),
        ]);

    return (
        <div className="space-y-8 animate-fade-in">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">My Dashboard</h1>
                <p className="text-gray-500 text-sm mt-0.5">{format(now, "EEEE, dd MMMM yyyy")}</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatsCard label="All My Tasks" value={myTasks} color="blue" />
                <StatsCard label="Pending" value={pending} color="gray" />
                <StatsCard label="In Progress" value={inProgress} color="blue" />
                <StatsCard label="Submitted" value={submitted} color="yellow" />
                <StatsCard label="Approved" value={approved} color="green" />
                <StatsCard label="Overdue" value={overdueCount} color="orange" description="Needs immediate attention" />
                <StatsCard label="Due Today" value={dueTodayCount} color="red" description="Submit before end of day" />
            </div>

            {/* Calendar — showing schedule */}
            <div className="space-y-4">
                <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">My Schedule</h2>
                        <p className="text-xs text-gray-400 font-medium">Monthly workload overview</p>
                    </div>
                </div>
                <div className="min-h-[800px]">
                    <TaskCalendar />
                </div>
            </div>

            {/* Due Today — highlighted */}
            {dueTodayTasks.length > 0 && (
                <div>
                    <h2 className="text-lg font-semibold text-gray-900 mb-3">⏰ Due Today</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {dueTodayTasks.map((task) => (
                            <Link key={task.id} href={`/tasks/${task.id}`} className="block bg-red-50 border border-red-200 rounded-xl p-4 hover:border-red-400 hover:shadow-md transition-all animate-slide-in">
                                <div className="flex items-start justify-between gap-2">
                                    <p className="font-semibold text-gray-900 truncate">{task.title}</p>
                                    <PriorityBadge priority={task.priority} />
                                </div>
                                <p className="text-xs text-gray-600 mt-1">From: {task.assignedBy.name}</p>
                                <div className="flex items-center gap-2 mt-2">
                                    <StatusBadge status={task.status} />
                                    <span className="text-xs text-red-600 font-medium whitespace-nowrap">Due: {format(new Date(task.dueDate), "hh:mm a")}</span>
                                </div>
                                <div className="mt-2 pt-2 border-t border-red-200/50 flex flex-wrap gap-x-4 gap-y-1">
                                    <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">
                                        Assigned: <span className="text-gray-700">{format(new Date(task.assignDate), "dd MMM")}</span>
                                    </p>
                                    <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">
                                        Created: <span className="text-gray-700">{format(new Date(task.createdAt), "dd MMM")}</span>
                                    </p>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            )}

            {/* Overdue Tasks */}
            {overdueTasks.length > 0 && (
                <div>
                    <h2 className="text-lg font-semibold text-gray-900 mb-3">🔴 Overdue Tasks</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {overdueTasks.map((task) => (
                            <Link key={task.id} href={`/tasks/${task.id}`} className="block bg-orange-50 border border-orange-200 rounded-xl p-4 hover:border-orange-400 hover:shadow-md transition-all">
                                <div className="flex items-start justify-between gap-2">
                                    <p className="font-semibold text-gray-900 truncate">{task.title}</p>
                                    <OverdueBadge />
                                </div>
                                <p className="text-xs text-gray-600 mt-1">From: {task.assignedBy.name}</p>
                                <div className="flex items-center gap-2 mt-2">
                                    <StatusBadge status={task.status} />
                                    <span className="text-xs text-orange-700 font-medium whitespace-nowrap">
                                        Was due {formatDistanceToNow(new Date(task.dueDate), { addSuffix: true })}
                                    </span>
                                </div>
                                <div className="mt-2 pt-2 border-t border-orange-200/50 flex flex-wrap gap-x-4 gap-y-1">
                                    <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">
                                        Assigned: <span className="text-gray-700">{format(new Date(task.assignDate), "dd MMM")}</span>
                                    </p>
                                    <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">
                                        Created: <span className="text-gray-700">{format(new Date(task.createdAt), "dd MMM")}</span>
                                    </p>
                                </div>
                            </Link>
                        ))}
                    </div>
                </div>
            )}

            {/* Active Tasks */}
            <div>
                <div className="flex items-center justify-between mb-3">
                    <h2 className="text-lg font-semibold text-gray-900">Active Tasks</h2>
                    <Link href="/tasks" className="text-sm text-blue-600 hover:underline">View all →</Link>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeTasks.map((task) => (
                        <Link key={task.id} href={`/tasks/${task.id}`} className="block bg-white border border-gray-200 rounded-xl p-4 hover:border-blue-300 hover:shadow-md transition-all">
                            <div className="flex items-start justify-between gap-2">
                                <p className="font-semibold text-gray-900 truncate">{task.title}</p>
                                <PriorityBadge priority={task.priority} />
                            </div>
                            <p className="text-xs text-gray-500 mt-1">From: {task.assignedBy.name}</p>
                            <div className="flex items-center gap-2 mt-2">
                                <StatusBadge status={task.status} />
                                <span className="text-xs text-gray-500 font-medium whitespace-nowrap">Due {format(new Date(task.dueDate), "dd MMM yyyy")}</span>
                            </div>
                            <div className="mt-2 pt-2 border-t border-gray-100 flex flex-wrap gap-x-4 gap-y-1">
                                <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">
                                    Assigned: <span className="text-gray-600">{format(new Date(task.assignDate), "dd MMM")}</span>
                                </p>
                                <p className="text-[10px] text-gray-400 font-medium uppercase tracking-wider">
                                    Created: <span className="text-gray-600">{format(new Date(task.createdAt), "dd MMM")}</span>
                                </p>
                            </div>
                        </Link>
                    ))}
                    {activeTasks.length === 0 && (
                        <div className="col-span-2 bg-green-50 border border-green-200 rounded-xl p-8 text-center">
                            <p className="text-green-700 font-medium">🎉 No active tasks. You&apos;re all caught up!</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
