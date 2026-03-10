import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { Role, TaskStatus, Priority } from "@prisma/client";
import { format, isToday } from "date-fns";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/badges";
import { CreateTaskForm } from "@/components/dashboard/create-task-form";
import { BulkTaskUploadForm } from "@/components/dashboard/bulk-task-upload-form";
import { TaskFilterBar } from "@/components/dashboard/task-filter-bar";

export const metadata = {
    title: "Tasks — TaskFlow",
};

interface PageProps {
    searchParams: Promise<{
        action?: string;
        status?: TaskStatus;
        priority?: Priority;
        projectId?: string;
        employeeId?: string;
        dueToday?: string;
        search?: string;
    }>;
}

type TaskRow = {
    id: string;
    title: string;
    description: string | null;
    assignDate: Date;
    createdAt: Date;
    dueDate: Date;
    isLate: boolean;
    status: TaskStatus;
    priority: Priority;
    project: { id: string; name: string } | null;
    assignedTo: { name: string; email: string; role: Role };
    assignedBy: { name: string; email: string; role: Role };
};

const PRIORITY_BADGE: Record<Priority, string> = {
    LOW: "bg-gray-100 text-gray-500",
    MEDIUM: "bg-blue-100 text-blue-600",
    HIGH: "bg-orange-100 text-orange-600",
    URGENT: "bg-red-100 text-red-600",
};

function TaskTable({ tasks, emptyLabel }: { tasks: TaskRow[]; emptyLabel: string }) {
    return (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        <tr>
                            <th className="px-5 py-3.5">Task</th>
                            <th className="px-5 py-3.5">Status</th>
                            <th className="px-5 py-3.5">Priority</th>
                            <th className="px-5 py-3.5">Project</th>
                            <th className="px-5 py-3.5">Assigned To</th>
                            <th className="px-5 py-3.5">Assigned By</th>
                            <th className="px-5 py-3.5">Due Date</th>
                            <th className="px-5 py-3.5"></th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {tasks.map((task) => (
                            <tr key={task.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-5 py-3.5 max-w-xs">
                                    <p className="text-sm font-semibold text-gray-900 truncate">{task.title}</p>
                                    {task.description && (
                                        <p className="text-xs text-gray-400 truncate">{task.description}</p>
                                    )}
                                    <p className="text-[10px] text-gray-400 mt-0.5">
                                        Due {format(new Date(task.dueDate), "dd MMM")}
                                        {isToday(new Date(task.dueDate)) && (
                                            <span className="ml-1.5 text-orange-500 font-semibold">· Today</span>
                                        )}
                                    </p>
                                </td>
                                <td className="px-5 py-3.5">
                                    <StatusBadge status={task.status} />
                                </td>
                                <td className="px-5 py-3.5">
                                    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${PRIORITY_BADGE[task.priority]}`}>
                                        {task.priority}
                                    </span>
                                </td>
                                <td className="px-5 py-3.5 text-xs text-gray-500">
                                    {task.project ? (
                                        <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full font-medium">
                                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
                                            </svg>
                                            {task.project.name}
                                        </span>
                                    ) : (
                                        <span className="text-gray-300">—</span>
                                    )}
                                </td>
                                <td className="px-5 py-3.5 text-sm text-gray-700 font-medium">
                                    {task.assignedTo.name}
                                </td>
                                <td className="px-5 py-3.5 text-sm">
                                    <div className="flex flex-col items-start gap-0.5">
                                        <span className="font-medium text-gray-900">{task.assignedBy.name}</span>
                                        <span className="text-[9px] font-bold tracking-widest text-gray-400 uppercase">{task.assignedBy.role.replace("_", " ")}</span>
                                    </div>
                                </td>
                                <td className="px-5 py-3.5">
                                    <p className={`text-xs ${task.isLate ? "text-red-600 font-semibold" : "text-gray-600"}`}>
                                        {format(new Date(task.dueDate), "dd MMM yyyy")}
                                        <span className="text-gray-400 block">{format(new Date(task.dueDate), "hh:mm a")}</span>
                                    </p>
                                    {task.isLate && (
                                        <span className="text-[10px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded font-semibold uppercase">Late</span>
                                    )}
                                </td>
                                <td className="px-5 py-3.5">
                                    <Link
                                        href={`/tasks/${task.id}`}
                                        className="text-xs font-semibold text-blue-600 hover:text-blue-500 hover:underline whitespace-nowrap"
                                    >
                                        View →
                                    </Link>
                                </td>
                            </tr>
                        ))}
                        {tasks.length === 0 && (
                            <tr>
                                <td colSpan={8} className="px-6 py-12 text-center">
                                    <div className="flex flex-col items-center gap-2 text-gray-400">
                                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                                        </svg>
                                        <p className="text-sm">{emptyLabel}</p>
                                    </div>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function SectionHeader({ icon, title, count, color }: {
    icon: React.ReactNode; title: string; count: number; color: string;
}) {
    return (
        <div className="flex items-center gap-2.5">
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${color}`}>{icon}</div>
            <h2 className="text-sm font-semibold text-gray-800">{title}</h2>
            <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-gray-100 text-xs font-semibold text-gray-500">
                {count}
            </span>
        </div>
    );
}

export default async function TasksPage({ searchParams }: PageProps) {
    const session = await getServerSession(authOptions);
    if (!session) redirect("/login");

    const params = await searchParams;
    const isCreateAction = params.action === "create";
    const isBulkUploadAction = params.action === "bulk-upload";
    const userId = session.user.id;
    const role = session.user.role;
    const isEmployee = role === Role.EMPLOYEE;
    const isPrivileged = role === Role.ADMIN || role === Role.SUPER_ADMIN;

    // ── Build where clause ─────────────────────────────────
    const andConditions: any[] = [];

    if (params.status) andConditions.push({ status: params.status });
    if (params.priority) andConditions.push({ priority: params.priority });
    if (params.projectId) andConditions.push({ projectId: params.projectId });
    if (params.employeeId) andConditions.push({ assignedToId: params.employeeId });
    if (params.dueToday === "1") {
        const start = new Date(); start.setHours(0, 0, 0, 0);
        const end = new Date(); end.setHours(23, 59, 59, 999);
        andConditions.push({ dueDate: { gte: start, lte: end } });
    }
    if (params.search) {
        andConditions.push({
            OR: [
                { title: { contains: params.search, mode: 'insensitive' } },
                { description: { contains: params.search, mode: 'insensitive' } },
            ]
        });
    }

    const baseFilters = andConditions.length > 0 ? { AND: andConditions } : {};

    const includeFields = {
        assignedTo: { select: { name: true, email: true, role: true } },
        assignedBy: { select: { name: true, email: true, role: true } },
        project: { select: { id: true, name: true } },
    };

    // ── Fetch tasks ─────────────────────────────────────────
    let myTasks: TaskRow[] = [];
    let assignedByMeTasks: TaskRow[] = [];

    if (isEmployee) {
        [myTasks, assignedByMeTasks] = await Promise.all([
            prisma.task.findMany({
                where: { assignedToId: userId, ...baseFilters },
                include: includeFields,
                orderBy: { updatedAt: "desc" },
            }),
            prisma.task.findMany({
                where: { assignedById: userId, ...baseFilters },
                include: includeFields,
                orderBy: { updatedAt: "desc" },
            }),
        ]);
    } else if (role === Role.ADMIN) {
        myTasks = await prisma.task.findMany({
            where: { assignedById: userId, ...baseFilters },
            include: includeFields,
            orderBy: { updatedAt: "desc" },
        });
    } else {
        myTasks = await prisma.task.findMany({
            where: baseFilters,
            include: includeFields,
            orderBy: { updatedAt: "desc" },
        });
    }

    // ── Fetch filter options (admin/superadmin only) ─────────
    let filterProjects: { id: string; name: string }[] = [];
    let filterEmployees: { id: string; name: string }[] = [];

    if (isPrivileged) {
        [filterProjects, filterEmployees] = await Promise.all([
            prisma.project.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
            prisma.user.findMany({
                where: { role: Role.EMPLOYEE, isActive: true },
                select: { id: true, name: true },
                orderBy: { name: "asc" },
            }),
        ]);
    }

    return (
        <div className="space-y-5 animate-fade-in">

            {/* Page header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Task Management</h1>
                    <p className="text-gray-500 text-sm mt-0.5">
                        {isEmployee ? "Your tasks & tasks you've assigned" : "All tasks in your purview"}
                        {params.search && (
                            <span className="block mt-1 text-blue-600 font-medium italic">
                                Showing results for &ldquo;{params.search}&rdquo;
                            </span>
                        )}
                    </p>
                </div>
                {!isCreateAction && !isBulkUploadAction && (
                    <div className="flex items-center gap-3">
                        {isPrivileged && (
                            <Link
                                href="/tasks?action=bulk-upload"
                                className="inline-flex items-center gap-2 px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg text-sm font-semibold hover:bg-gray-50 transition-colors shadow-sm"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                </svg>
                                Bulk Upload
                            </Link>
                        )}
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
                )}
            </div>

            {/* Filter bar — admins & super-admins only */}
            {isPrivileged && (
                <TaskFilterBar
                    projects={filterProjects}
                    employees={filterEmployees}
                    current={{
                        status: params.status,
                        priority: params.priority,
                        projectId: params.projectId,
                        employeeId: params.employeeId,
                        dueToday: params.dueToday,
                        search: params.search,
                    }}
                />
            )}

            {/* Create Task Form */}
            {isCreateAction && (
                <div className="bg-white p-6 rounded-xl border border-blue-200 shadow-sm max-w-2xl">
                    <div className="flex items-center justify-between mb-5">
                        <h2 className="text-base font-semibold text-blue-700">Assign New Task</h2>
                        <Link href="/tasks" className="text-gray-400 hover:text-gray-600 transition-colors">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </Link>
                    </div>
                    <CreateTaskForm />
                </div>
            )}

            {/* Bulk Upload Form */}
            {isBulkUploadAction && isPrivileged && (
                <div className="bg-white p-6 rounded-xl border border-blue-200 shadow-sm max-w-2xl">
                    <div className="flex items-center justify-between mb-5">
                        <h2 className="text-base font-semibold text-blue-700">Bulk Upload Tasks</h2>
                        <Link href="/tasks" className="text-gray-400 hover:text-gray-600 transition-colors">
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </Link>
                    </div>
                    <BulkTaskUploadForm />
                </div>
            )}

            {/* Task tables */}
            {isEmployee ? (
                <>
                    <div className="space-y-2.5">
                        <SectionHeader
                            title="Assigned to Me" count={myTasks.length}
                            color="bg-blue-50 text-blue-600"
                            icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>}
                        />
                        <TaskTable tasks={myTasks} emptyLabel="No tasks assigned to you." />
                    </div>
                    <div className="space-y-2.5">
                        <SectionHeader
                            title="Assigned by Me" count={assignedByMeTasks.length}
                            color="bg-violet-50 text-violet-600"
                            icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7l3 3 4-4" /></svg>}
                        />
                        <TaskTable tasks={assignedByMeTasks} emptyLabel="You haven't assigned any tasks yet." />
                    </div>
                </>
            ) : role === Role.SUPER_ADMIN ? (
                <div className="space-y-8">
                    <div className="space-y-2.5">
                        <SectionHeader
                            title="Super Admin Master List (Assigned By Super Admins)" count={myTasks.filter(t => t.assignedBy.role === Role.SUPER_ADMIN).length}
                            color="bg-purple-50 text-purple-600"
                            icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>}
                        />
                        <TaskTable tasks={myTasks.filter(t => t.assignedBy.role === Role.SUPER_ADMIN)} emptyLabel="No tasks assigned by Super Admins." />
                    </div>
                    
                    <div className="space-y-2.5">
                        <SectionHeader
                            title="Tasks Assigned By Admins" count={myTasks.filter(t => t.assignedBy.role === Role.ADMIN).length}
                            color="bg-blue-50 text-blue-600"
                            icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>}
                        />
                        <TaskTable tasks={myTasks.filter(t => t.assignedBy.role === Role.ADMIN)} emptyLabel="No tasks assigned by Admins." />
                    </div>

                    <div className="space-y-2.5">
                        <SectionHeader
                            title="Peer-to-Peer Tasks (Assigned By Employees)" count={myTasks.filter(t => t.assignedBy.role === Role.EMPLOYEE).length}
                            color="bg-green-50 text-green-600"
                            icon={<svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>}
                        />
                        <TaskTable tasks={myTasks.filter(t => t.assignedBy.role === Role.EMPLOYEE)} emptyLabel="No tasks assigned by Employees." />
                    </div>
                </div>
            ) : (
                <TaskTable tasks={myTasks} emptyLabel="No tasks found matching your filters." />
            )}
        </div>
    );
}
