import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { Role, TaskStatus } from "@prisma/client";
import { StatsCard } from "@/components/ui/stats-card";
import { StatusBadge, PriorityBadge, LateBadge } from "@/components/ui/badges";
import { formatDistanceToNow, format } from "date-fns";
import Link from "next/link";
import { SuperAdminCalendar } from "@/components/dashboard/super-admin-calendar";

export const metadata = {
    title: "Super Admin Dashboard — TaskFlow",
};

export default async function SuperAdminDashboardPage() {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== Role.SUPER_ADMIN) redirect("/login");

    const now = new Date();

    const [totalTasks, pending, inProgress, submitted, approved, rejected, lateSubmissions, overdueCount, pendingReviewTasks, employeeList, recentActivity] =
        await Promise.all([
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
                where: { status: TaskStatus.SUBMITTED },
                select: {
                    id: true, title: true, priority: true, dueDate: true, submittedDate: true, isLate: true,
                    assignedTo: { select: { name: true } },
                },
                orderBy: { submittedDate: "asc" },
                take: 20,
            }),
            prisma.user.findMany({
                where: { role: Role.EMPLOYEE, isActive: true },
                select: {
                    id: true, name: true, email: true,
                    _count: { select: { assignedTasks: true } },
                },
                take: 20,
                orderBy: { createdAt: "desc" },
            }),
            prisma.task.findMany({
                select: {
                    id: true, title: true, status: true, updatedAt: true,
                    assignedTo: { select: { name: true } },
                    assignedBy: { select: { name: true } },
                },
                orderBy: { updatedAt: "desc" },
                take: 8,
            }),
        ]);

    return (
        <div className="space-y-8 animate-fade-in">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Super Admin Dashboard</h1>
                    <p className="text-gray-500 text-sm mt-0.5">System-wide overview — {format(now, "EEEE, dd MMMM yyyy")}</p>
                </div>
                <div className="flex gap-3">
                    <Link
                        href="/dashboard/super-admin/admins?action=create"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-semibold hover:bg-purple-500 transition-colors shadow-sm"
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Create Admin
                    </Link>
                    <Link
                        href="/tasks?action=create"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-500 transition-colors shadow-sm"
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Assign Task
                    </Link>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
                <StatsCard label="Total Tasks" value={totalTasks} color="blue" />
                <StatsCard label="Pending" value={pending} color="gray" />
                <StatsCard label="In Progress" value={inProgress} color="blue" />
                <StatsCard label="Submitted" value={submitted} color="yellow" description="Awaiting review" />
                <StatsCard label="Approved" value={approved} color="green" />
                <StatsCard label="Rejected" value={rejected} color="red" />
                <StatsCard label="Overdue" value={overdueCount} color="orange" description="Requires immediate action" />
                <StatsCard label="Late Submissions" value={lateSubmissions} color="red" description="Submitted after deadline" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Pending Review */}
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col h-[500px]">
                    <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between shrink-0">
                        <h2 className="font-semibold text-gray-900">Tasks Awaiting Review</h2>
                        <Link href="/tasks?status=SUBMITTED" className="text-sm text-blue-600 hover:underline">View all →</Link>
                    </div>
                    <div className="flex-1 overflow-y-auto divide-y divide-gray-50 scrollbar-thin scrollbar-thumb-gray-200 hover:scrollbar-thumb-gray-300 transition-colors">
                        {pendingReviewTasks.map((task) => (
                            <Link key={task.id} href={`/tasks/${task.id}`} className="px-6 py-3 flex items-center justify-between gap-3 hover:bg-yellow-50 transition-colors">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-0.5">
                                        <p className="text-sm font-medium text-gray-900 truncate">{task.title}</p>
                                        {task.isLate && <LateBadge />}
                                    </div>
                                    <p className="text-xs text-gray-500">
                                        {task.assignedTo.name} · Due {format(new Date(task.dueDate), "dd MMM")}
                                    </p>
                                </div>
                                <div className="shrink-0">
                                    <PriorityBadge priority={task.priority} />
                                </div>
                            </Link>
                        ))}
                        {pendingReviewTasks.length === 0 && (
                            <div className="h-full flex flex-col items-center justify-center p-6 text-center opacity-60">
                                <p className="text-2xl mb-2">🎉</p>
                                <p className="text-sm text-gray-500 italic">No tasks pending review!</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Employee List */}
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col h-[500px]">
                    <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between shrink-0">
                        <h2 className="font-semibold text-gray-900">Employee Overview</h2>
                        <Link href="/dashboard/super-admin/employees" className="text-sm text-blue-600 hover:underline">View all →</Link>
                    </div>
                    <div className="flex-1 overflow-y-auto divide-y divide-gray-50 scrollbar-thin scrollbar-thumb-gray-200 hover:scrollbar-thumb-gray-300 transition-colors">
                        {employeeList.map((emp) => (
                            <Link 
                                key={emp.id} 
                                href={`/dashboard/super-admin/performance/${emp.id}`}
                                className="px-6 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors group"
                                title={`View performance history for ${emp.name}`}
                            >
                                <div className="min-w-0 pr-3">
                                    <p className="text-sm font-medium text-gray-900 truncate group-hover:text-blue-600 transition-colors">{emp.name}</p>
                                    <p className="text-xs text-gray-500 truncate">{emp.email}</p>
                                </div>
                                <span className="text-[10px] font-semibold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full shrink-0 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                                    {emp._count.assignedTasks} tasks
                                </span>
                            </Link>
                        ))}
                        {employeeList.length === 0 && (
                            <div className="h-full flex items-center justify-center p-6 text-center text-gray-500">
                                <p className="text-sm">No employees yet.</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Recent Activity */}
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col h-[500px]">
                    <div className="px-6 py-4 border-b border-gray-100 shrink-0">
                        <h2 className="font-semibold text-gray-900">Recent Activity</h2>
                    </div>
                    <div className="flex-1 overflow-y-auto divide-y divide-gray-50 scrollbar-thin scrollbar-thumb-gray-200 hover:scrollbar-thumb-gray-300 transition-colors">
                        {recentActivity.map((task) => (
                            <Link
                                key={task.id}
                                href={`/tasks/${task.id}`}
                                className="px-6 py-3 flex items-start justify-between gap-3 hover:bg-gray-50 transition-colors"
                            >
                                <div className="flex-1 min-w-0 pr-4">
                                    <p className="text-sm font-medium text-gray-900 truncate mb-0.5">{task.title}</p>
                                    <p className="text-xs text-gray-500 truncate">
                                        {task.assignedBy.name} → {task.assignedTo.name}
                                    </p>
                                </div>
                                <div className="flex flex-col items-end gap-1 shrink-0">
                                    <StatusBadge status={task.status} />
                                    <span className="text-xs text-gray-400">
                                        {formatDistanceToNow(new Date(task.updatedAt), { addSuffix: true })}
                                    </span>
                                </div>
                            </Link>
                        ))}
                        {recentActivity.length === 0 && (
                            <div className="h-full flex items-center justify-center p-6 text-center text-gray-500">
                                <p className="text-sm">No activity yet.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ── Super Calendar ─────────────────────────── */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                <SuperAdminCalendar />
            </div>
        </div>
    );
}
