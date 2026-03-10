import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { Role, TaskStatus } from "@prisma/client";
import Link from "next/link";
import { format } from "date-fns";

export async function generateMetadata({ params }: { params: Promise<{ employeeId: string }> }) {
    const { employeeId } = await params;
    const employee = await prisma.user.findFirst({
        where: { id: employeeId, role: Role.EMPLOYEE },
        select: { name: true }
    });
    
    return {
        title: employee ? `${employee.name} — Performance History` : "Performance History",
    };
}

interface PageProps {
    params: Promise<{ employeeId: string }>;
    searchParams: Promise<{ search?: string }>;
}

export default async function EmployeePerformanceDetailPage({ params, searchParams }: PageProps) {
    const session = await getServerSession(authOptions);
    if (!session || (session.user.role !== Role.SUPER_ADMIN && session.user.role !== Role.ADMIN)) {
        redirect("/login");
    }

    const { employeeId } = await params;
    const { search } = await searchParams;

    const employee = await prisma.user.findFirst({
        where: { id: employeeId, role: Role.EMPLOYEE },
        include: {
            assignedTasks: {
                where: search ? {
                    OR: [
                        { title: { contains: search, mode: 'insensitive' } },
                        { description: { contains: search, mode: 'insensitive' } },
                    ]
                } : {},
                orderBy: { assignDate: 'desc' },
                include: {
                    assignedBy: { select: { name: true } },
                    project: { select: { name: true } }
                }
            }
        }
    });

    if (!employee) notFound();

    // If Admin, check if they manage this employee
    if (session.user.role === Role.ADMIN && employee.createdBy !== session.user.id) {
        // Find if admin has assigned any task to this employee (some flexibility)
        const hasAssignedTask = employee.assignedTasks.some(t => t.assignedById === session.user.id);
        if (!hasAssignedTask) redirect("/dashboard/admin/performance");
    }

    const totalTasks = employee.assignedTasks.length;
    const completedTasks = employee.assignedTasks.filter(t => t.status === TaskStatus.APPROVED).length;
    const submittedTasks = employee.assignedTasks.filter(t => t.status === TaskStatus.SUBMITTED).length;
    const lateSubmissions = employee.assignedTasks.filter(t => t.isLate).length;
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return (
        <div className="space-y-8 animate-fade-in pb-12">
            {/* Header */}
            <div>
                <Link 
                    href={session.user.role === Role.SUPER_ADMIN ? "/dashboard/super-admin/performance" : "/dashboard/admin/performance"}
                    className="text-sm font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1 mb-2"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back to Overview
                </Link>
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">{employee.name}</h1>
                        <p className="text-gray-500 text-sm mt-0.5">{employee.email} • Employee Performance History</p>
                    </div>
                </div>
            </div>

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Total Tasks</p>
                    <p className="text-3xl font-bold text-gray-900">{totalTasks}</p>
                </div>
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Completion Rate</p>
                    <div className="flex items-end gap-2">
                        <p className="text-3xl font-bold text-green-600">{completionRate}%</p>
                        <div className="flex-1 h-2 bg-gray-100 rounded-full mb-2">
                            <div 
                                className="h-2 bg-green-500 rounded-full" 
                                style={{ width: `${completionRate}%` }}
                            ></div>
                        </div>
                    </div>
                </div>
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Late Submissions</p>
                    <p className={`text-3xl font-bold ${lateSubmissions > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                        {lateSubmissions}
                    </p>
                </div>
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Awaiting Review</p>
                    <p className={`text-3xl font-bold ${submittedTasks > 0 ? 'text-amber-600' : 'text-gray-400'}`}>
                        {submittedTasks}
                    </p>
                </div>
            </div>

            {/* Task History */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-gray-100">
                    <h2 className="text-lg font-bold text-gray-900">Task History</h2>
                    <p className="text-sm text-gray-500 mt-1">A complete record of all tasks assigned to this employee</p>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            <tr>
                                <th className="px-6 py-4">Task Name</th>
                                <th className="px-6 py-4">Project</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4">Assigned By</th>
                                <th className="px-6 py-4">Assigned On</th>
                                <th className="px-6 py-4">Due Date</th>
                                <th className="px-6 py-4 text-right">Performance</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {employee.assignedTasks.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-8 text-center text-gray-500 italic">
                                        No task history found for this employee.
                                    </td>
                                </tr>
                            ) : (
                                employee.assignedTasks.map((task) => (
                                    <tr key={task.id} className="hover:bg-blue-50/30 transition-colors group">
                                        <td className="px-6 py-4">
                                            <Link href={`/tasks/${task.id}`} className="block group/title">
                                                <p className="font-semibold text-gray-900 group-hover/title:text-blue-600 transition-colors">{task.title}</p>
                                                <p className="text-xs text-gray-500 truncate max-w-xs">{task.description}</p>
                                            </Link>
                                        </td>
                                        <td className="px-6 py-4 text-gray-600">
                                            {task.project?.name || <span className="text-gray-400">—</span>}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                                                task.status === 'APPROVED' ? 'bg-green-100 text-green-700' :
                                                task.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                                                task.status === 'SUBMITTED' ? 'bg-amber-100 text-amber-700' :
                                                task.status === 'IN_PROGRESS' ? 'bg-blue-100 text-blue-700' :
                                                'bg-gray-100 text-gray-700'
                                            }`}>
                                                {task.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-gray-600">
                                            {task.assignedBy.name}
                                        </td>
                                        <td className="px-6 py-4 text-gray-600">
                                            {format(new Date(task.assignDate), 'MMM d, yyyy')}
                                        </td>
                                        <td className="px-6 py-4 text-gray-600">
                                            {format(new Date(task.dueDate), 'MMM d, yyyy')}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex flex-col items-end">
                                                {task.status === 'APPROVED' ? (
                                                    <>
                                                        {task.isLate ? (
                                                            <span className="text-xs font-bold text-red-600">Late Submission</span>
                                                        ) : (
                                                            <span className="text-xs font-bold text-green-600">On Time</span>
                                                        )}
                                                        {task.submittedDate && (
                                                            <span className="text-[10px] text-gray-400 leading-tight">
                                                                Submitted {format(new Date(task.submittedDate), 'MMM d')}
                                                            </span>
                                                        )}
                                                    </>
                                                ) : (
                                                    <span className="text-xs text-gray-400 italic">In Progress</span>
                                                )}

                                                <Link 
                                                    href={`/tasks/${task.id}`}
                                                    className="inline-flex items-center gap-1.5 text-[10px] font-bold text-blue-600 hover:text-blue-700 mt-2 bg-blue-50 px-2 py-1 rounded-md transition-all opacity-0 group-hover:opacity-100"
                                                >
                                                    View Details
                                                    <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" />
                                                    </svg>
                                                </Link>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
