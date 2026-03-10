import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { Role, TaskStatus } from "@prisma/client";
import { StatsCard } from "@/components/ui/stats-card";
import { StatusBadge, PriorityBadge, LateBadge } from "@/components/ui/badges";
import { format, formatDistanceToNow } from "date-fns";
import Link from "next/link";
import { TaskCalendar } from "@/components/dashboard/task-calendar";

export const metadata = { title: "Admin Dashboard — TaskFlow" };

export default async function AdminDashboardPage() {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== Role.ADMIN) redirect("/login");

    const adminId = session.user.id;
    const now = new Date();
    const baseWhere = { assignedById: adminId };

    const [myAssignedTasks, pending, inProgress, submitted, approved, lateSubmissions, overdueCount, myEmployees, pendingReviewTasks] =
        await Promise.all([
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
                    id: true, name: true, email: true,
                    assignedTasks: { where: { assignedById: adminId }, select: { status: true } },
                },
            }),
            prisma.task.findMany({
                where: { ...baseWhere, status: TaskStatus.SUBMITTED },
                select: {
                    id: true, title: true, priority: true, dueDate: true, submittedDate: true, isLate: true,
                    assignedTo: { select: { name: true } },
                },
                orderBy: { submittedDate: "asc" },
                take: 5,
            }),
        ]);

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
                    <p className="text-gray-500 text-sm mt-0.5">{format(now, "EEEE, dd MMMM yyyy")}</p>
                </div>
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

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                <StatsCard label="My Assigned Tasks" value={myAssignedTasks} color="blue" />
                <StatsCard label="Pending" value={pending} color="gray" />
                <StatsCard label="In Progress" value={inProgress} color="blue" />
                <StatsCard label="Needs Review" value={submitted} color="yellow" description="Awaiting your approval" />
                <StatsCard label="Approved" value={approved} color="green" />
                <StatsCard label="Overdue" value={overdueCount} color="orange" />
                <StatsCard label="Late Submissions" value={lateSubmissions} color="red" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Pending Review */}
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
                    <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                        <h2 className="font-semibold text-gray-900">Tasks Awaiting Review</h2>
                        <Link href="/tasks?status=SUBMITTED" className="text-sm text-blue-600 hover:underline">View all →</Link>
                    </div>
                    <div className="divide-y divide-gray-50">
                        {pendingReviewTasks.map((task) => (
                            <Link key={task.id} href={`/tasks/${task.id}`} className="px-6 py-3 flex items-center gap-3 hover:bg-yellow-50 transition-colors block">
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <p className="text-sm font-medium text-gray-900 truncate">{task.title}</p>
                                        {task.isLate && <LateBadge />}
                                    </div>
                                    <p className="text-xs text-gray-500">
                                        {task.assignedTo.name} · Due {format(new Date(task.dueDate), "dd MMM")}
                                    </p>
                                </div>
                                <PriorityBadge priority={task.priority} />
                            </Link>
                        ))}
                        {pendingReviewTasks.length === 0 && (
                            <p className="px-6 py-4 text-sm text-gray-500">🎉 No tasks pending review!</p>
                        )}
                    </div>
                </div>

                {/* Employee Task Status Table */}
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
                    <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                        <h2 className="font-semibold text-gray-900">Employee Task Status</h2>
                        <Link href="/dashboard/admin/employees" className="text-sm text-blue-600 hover:underline">Manage →</Link>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b border-gray-100">
                                    <th className="px-4 py-2 text-left text-xs font-semibold text-gray-500">Employee</th>
                                    <th className="px-4 py-2 text-center text-xs font-semibold text-gray-400">Pend.</th>
                                    <th className="px-4 py-2 text-center text-xs font-semibold text-blue-400">In Prog.</th>
                                    <th className="px-4 py-2 text-center text-xs font-semibold text-yellow-500">Sub.</th>
                                    <th className="px-4 py-2 text-center text-xs font-semibold text-green-500">Done</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {myEmployees.map((emp) => {
                                    const counts = {
                                        pending: emp.assignedTasks.filter((t) => t.status === TaskStatus.PENDING).length,
                                        inProgress: emp.assignedTasks.filter((t) => t.status === TaskStatus.IN_PROGRESS).length,
                                        submitted: emp.assignedTasks.filter((t) => t.status === TaskStatus.SUBMITTED).length,
                                        approved: emp.assignedTasks.filter((t) => t.status === TaskStatus.APPROVED).length,
                                    };
                                    return (
                                        <tr 
                                            key={emp.id} 
                                            className="hover:bg-blue-50/50 transition-colors group"
                                        >
                                            <td className="px-4 py-3">
                                                <Link 
                                                    href={`/dashboard/admin/performance/${emp.id}`}
                                                    className="font-medium text-gray-900 hover:text-blue-600 transition-colors block"
                                                    title={`View performance history for ${emp.name}`}
                                                >
                                                    {emp.name}
                                                </Link>
                                                <p className="text-xs text-gray-500 truncate">{emp.email}</p>
                                            </td>
                                            <td className="px-4 py-3 text-center text-gray-500">{counts.pending}</td>
                                            <td className="px-4 py-3 text-center text-blue-600 font-medium">{counts.inProgress}</td>
                                            <td className="px-4 py-3 text-center text-yellow-600 font-medium">{counts.submitted}</td>
                                            <td className="px-4 py-3 text-center text-green-600 font-medium">{counts.approved}</td>
                                        </tr>
                                    );
                                })}
                                {myEmployees.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="px-4 py-4 text-center text-sm text-gray-500">
                                            No employees yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Team Schedule Hub */}
            <div className="space-y-4">
                <div className="flex items-center gap-2">
                    <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 shadow-sm">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                        </svg>
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-gray-900">Team Schedule Hub</h2>
                        <p className="text-xs text-gray-400 font-medium italic uppercase tracking-widest">Tactical Mission Overview</p>
                    </div>
                </div>
                <div>
                    <TaskCalendar />
                </div>
            </div>
        </div>
    );
}
