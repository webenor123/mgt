"use client";

import { useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { TaskStatus } from "@prisma/client";

interface TaskApprovalActionsProps {
    taskId: string;
}

export function TaskApprovalActions({ taskId }: TaskApprovalActionsProps) {
    const [loading, setLoading] = useState<TaskStatus | null>(null);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    const handleAction = async (status: TaskStatus) => {
        setLoading(status);
        setError(null);

        try {
            await axios.patch(`/api/tasks/${taskId}`, { status });
            router.refresh();
        } catch (err: any) {
            setError(err.response?.data?.error || "Failed to update task status.");
            setLoading(null);
        }
    };

    return (
        <div className="bg-white rounded-xl border border-gray-200 shadow-xl p-6 mt-6 animate-fade-in border-l-4 border-l-amber-400">
            <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-amber-50 rounded-lg">
                    <svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-5.618 1.04" />
                    </svg>
                </div>
                <div>
                    <h2 className="text-lg font-bold text-gray-900 leading-none">Review Submission</h2>
                    <p className="text-xs text-gray-500 mt-1">Status: <span className="text-amber-600 font-semibold uppercase">Submitted</span></p>
                </div>
            </div>
            
            <p className="text-sm text-gray-600 mb-6 mt-3 leading-relaxed">
                Task deliverables have been submitted. Please review the completion notes and any attached files before approving or rejecting.
            </p>

            {error && (
                <div className="mb-4 p-3 bg-red-50 text-red-600 border border-red-200 rounded-lg text-sm">
                    {error}
                </div>
            )}

            <div className="flex flex-wrap gap-4">
                <button
                    onClick={() => handleAction(TaskStatus.APPROVED)}
                    disabled={!!loading}
                    className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 disabled:opacity-50 transition-all shadow-lg shadow-emerald-100 active:scale-95 group"
                >
                    {loading === TaskStatus.APPROVED ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent animate-spin rounded-full" />
                    ) : (
                        <svg className="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                        </svg>
                    )}
                    {loading === TaskStatus.APPROVED ? "Approving..." : "Approve Task"}
                </button>

                <button
                    onClick={() => handleAction(TaskStatus.REJECTED)}
                    disabled={!!loading}
                    className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-red-600 font-bold rounded-xl border-2 border-red-100 hover:bg-red-50 hover:border-red-200 disabled:opacity-50 transition-all active:scale-95 group"
                >
                    {loading === TaskStatus.REJECTED ? (
                         <div className="w-5 h-5 border-2 border-red-600 border-t-transparent animate-spin rounded-full" />
                    ) : (
                        <svg className="w-5 h-5 group-hover:rotate-90 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    )}
                    {loading === TaskStatus.REJECTED ? "Rejecting..." : "Reject & Send Back"}
                </button>
            </div>
        </div>
    );
}
