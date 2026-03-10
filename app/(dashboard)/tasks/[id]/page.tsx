import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notFound, redirect } from "next/navigation";
import { Role, TaskStatus } from "@prisma/client";
import { format } from "date-fns";
import Link from "next/link";
import { TaskComments } from "@/components/dashboard/task-comments";
import { TaskSubmissionForm } from "@/components/dashboard/task-submission-form";
import { TaskApprovalActions } from "@/components/dashboard/task-approval-actions";

interface PageProps {
    params: Promise<{ id: string }>;
}

const STATUS_STYLES: Record<TaskStatus, string> = {
    PENDING: "bg-gray-100 text-gray-600",
    IN_PROGRESS: "bg-blue-100 text-blue-700",
    SUBMITTED: "bg-amber-100 text-amber-700",
    APPROVED: "bg-emerald-100 text-emerald-700",
    REJECTED: "bg-red-100 text-red-600",
};

const PRIORITY_STYLES: Record<string, string> = {
    LOW: "bg-gray-100 text-gray-500",
    MEDIUM: "bg-blue-100 text-blue-600",
    HIGH: "bg-orange-100 text-orange-600",
    URGENT: "bg-red-100 text-red-600",
};

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">{label}</span>
            <span className="text-sm font-medium text-gray-800">{value}</span>
        </div>
    );
}

export default async function TaskDetailsPage({ params }: PageProps) {
    const session = await getServerSession(authOptions);
    if (!session) redirect("/login");

    const { id } = await params;

    const task = await prisma.task.findUnique({
        where: { id },
        include: {
            assignedTo: { select: { id: true, name: true, email: true } },
            assignedBy: { select: { id: true, name: true, email: true } },
            project: { select: { id: true, name: true } },
        },
    });

    if (!task) notFound();

    const isEmployee = session.user.role === Role.EMPLOYEE;
    const isAdmin = session.user.role === Role.ADMIN;
    const isSuperAdmin = session.user.role === Role.SUPER_ADMIN;

    if (isEmployee && task.assignedToId !== session.user.id && task.assignedById !== session.user.id) redirect("/dashboard/employee");
    if (isAdmin && task.assignedById !== session.user.id && task.assignedToId !== session.user.id && !isSuperAdmin) {
        if (!isSuperAdmin) redirect("/dashboard/admin");
    }

    return (
        <div className="max-w-5xl mx-auto space-y-6 pb-12 animate-fade-in">

            {/* Back link */}
            <Link href="/tasks" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-blue-600 transition-colors group">
                <svg className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to Tasks
            </Link>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

                {/* ── Main detail card ───────────────────────── */}
                <div className="lg:col-span-2 space-y-4">

                    {/* Title card */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                        <div className="flex items-start justify-between gap-4 mb-4">
                            <h1 className="text-xl font-bold text-gray-900 leading-snug">{task.title}</h1>
                            <span className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold ${STATUS_STYLES[task.status]}`}>
                                {task.status.replace("_", " ")}
                            </span>
                        </div>

                        {task.description ? (
                            <p className="text-sm text-gray-600 leading-relaxed">{task.description}</p>
                        ) : (
                            <p className="text-sm text-gray-400 italic">No description provided.</p>
                        )}
                    </div>

                    {/* Meta grid */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                        <h2 className="text-sm font-semibold text-gray-700 mb-4">Task Details</h2>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-5">
                            <InfoRow label="Priority" value={
                                <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${PRIORITY_STYLES[task.priority]}`}>
                                    {task.priority}
                                </span>
                            } />
                            <InfoRow label="Due Date" value={format(new Date(task.dueDate), "dd MMM yyyy · hh:mm a")} />
                            {task.project && (
                                <InfoRow label="Project" value={
                                    <span className="inline-flex items-center gap-1 text-blue-600">
                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
                                        </svg>
                                        {task.project.name}
                                    </span>
                                } />
                            )}
                            <InfoRow label="Assigned Date" value={format(new Date(task.assignDate), "dd MMM yyyy")} />
                            <InfoRow label="Created" value={format(new Date(task.createdAt), "dd MMM yyyy")} />
                            {task.isLate && (
                                <InfoRow label="Late" value={
                                    <span className="inline-flex items-center gap-1 text-red-600 font-semibold text-xs">
                                        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                        </svg>
                                        Submitted late
                                    </span>
                                } />
                            )}
                        </div>
                    </div>

                    {/* People card */}
                    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                        <h2 className="text-sm font-semibold text-gray-700 mb-4">People</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* Assigned to */}
                            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white font-semibold text-sm flex items-center justify-center shrink-0">
                                    {task.assignedTo.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs font-medium text-gray-400 mb-0.5">Assigned to</p>
                                    <p className="text-sm font-semibold text-gray-800 truncate">{task.assignedTo.name}</p>
                                    <p className="text-xs text-gray-400 truncate">{task.assignedTo.email}</p>
                                </div>
                            </div>

                            {/* Assigned by */}
                            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                                <div className="w-9 h-9 rounded-lg bg-gray-700 text-white font-semibold text-sm flex items-center justify-center shrink-0">
                                    {task.assignedBy.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs font-medium text-gray-400 mb-0.5">Assigned by</p>
                                    <p className="text-sm font-semibold text-gray-800 truncate">{task.assignedBy.name}</p>
                                    <p className="text-xs text-gray-400 truncate">{task.assignedBy.email}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Completion notes (if any) */}
                    {task.completionNotes && (
                        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
                            <h2 className="text-sm font-semibold text-gray-700 mb-3">Completion Notes</h2>
                            <p className="text-sm text-gray-600 leading-relaxed">{task.completionNotes}</p>
                            {task.fileUrl && (
                                <a
                                    href={task.fileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-2 mt-3 text-sm text-blue-600 hover:underline font-medium"
                                >
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                                    </svg>
                                    View attached file
                                </a>
                            )}
                        </div>
                    )}

                    {/* Approval block for admins/superadmins */}
                    {(isSuperAdmin || (isAdmin && task.assignedById === session.user.id)) && task.status === TaskStatus.SUBMITTED && (
                        <TaskApprovalActions taskId={task.id} />
                    )}

                    {/* Submission block for employees */}
                    {isEmployee && task.assignedToId === session.user.id && (task.status === TaskStatus.PENDING || task.status === TaskStatus.IN_PROGRESS || task.status === TaskStatus.REJECTED) && (
                        <TaskSubmissionForm taskId={task.id} />
                    )}
                </div>

                {/* ── Comments sidebar ─────────────────────── */}
                <div className="lg:col-span-1">
                    <TaskComments taskId={task.id} currentUserId={session.user.id} />
                </div>
            </div>
        </div>
    );
}
