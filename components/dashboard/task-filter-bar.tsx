"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback, useTransition } from "react";
import { Priority, TaskStatus } from "@prisma/client";

interface FilterOption { id: string; name: string; }

interface TaskFilterBarProps {
    projects: FilterOption[];
    employees: FilterOption[];
    current: {
        status?: string;
        priority?: string;
        projectId?: string;
        employeeId?: string;
        dueToday?: string;
        search?: string;
    };
}

const STATUS_OPTIONS: { label: string; value: TaskStatus | "" }[] = [
    { label: "All Statuses", value: "" },
    { label: "Pending", value: "PENDING" },
    { label: "In Progress", value: "IN_PROGRESS" },
    { label: "Submitted", value: "SUBMITTED" },
    { label: "Approved", value: "APPROVED" },
    { label: "Rejected", value: "REJECTED" },
];

const PRIORITY_OPTIONS: { label: string; value: Priority | "" }[] = [
    { label: "All Priorities", value: "" },
    { label: "Low", value: "LOW" },
    { label: "Medium", value: "MEDIUM" },
    { label: "High", value: "HIGH" },
    { label: "Urgent", value: "URGENT" },
];

export function TaskFilterBar({ projects, employees, current }: TaskFilterBarProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [isPending, startTransition] = useTransition();

    const updateParam = useCallback(
        (key: string, value: string) => {
            const params = new URLSearchParams(searchParams.toString());
            if (value) params.set(key, value);
            else params.delete(key);
            // Keep action param if present
            startTransition(() => router.replace(`${pathname}?${params.toString()}`));
        },
        [pathname, router, searchParams]
    );

    const clearAll = () => {
        const params = new URLSearchParams();
        if (searchParams.get("action")) params.set("action", searchParams.get("action")!);
        if (searchParams.get("search")) params.set("search", searchParams.get("search")!);
        startTransition(() => router.replace(`${pathname}?${params.toString()}`));
    };

    const hasFilters = !!(current.status || current.priority || current.projectId || current.employeeId || current.dueToday);

    return (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
            <div className="flex flex-wrap items-center gap-3">

                {/* Today Due toggle */}
                <button
                    onClick={() => updateParam("dueToday", current.dueToday === "1" ? "" : "1")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${current.dueToday === "1"
                            ? "bg-orange-500 text-white border-orange-500 shadow-sm"
                            : "bg-white text-gray-600 border-gray-300 hover:border-orange-400 hover:text-orange-600"
                        }`}
                >
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Due Today
                </button>

                {/* Status */}
                <div className="relative">
                    <select
                        value={current.status ?? ""}
                        onChange={e => updateParam("status", e.target.value)}
                        className={`pl-3 pr-8 py-1.5 text-xs font-medium border rounded-lg appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${current.status ? "border-blue-400 bg-blue-50 text-blue-700" : "border-gray-300 bg-white text-gray-600"
                            }`}
                    >
                        {STATUS_OPTIONS.map(o => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                    </select>
                    <svg className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </div>

                {/* Priority */}
                <div className="relative">
                    <select
                        value={current.priority ?? ""}
                        onChange={e => updateParam("priority", e.target.value)}
                        className={`pl-3 pr-8 py-1.5 text-xs font-medium border rounded-lg appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${current.priority ? "border-purple-400 bg-purple-50 text-purple-700" : "border-gray-300 bg-white text-gray-600"
                            }`}
                    >
                        {PRIORITY_OPTIONS.map(o => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                    </select>
                    <svg className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                    </svg>
                </div>

                {/* Project */}
                {projects.length > 0 && (
                    <div className="relative">
                        <select
                            value={current.projectId ?? ""}
                            onChange={e => updateParam("projectId", e.target.value)}
                            className={`pl-3 pr-8 py-1.5 text-xs font-medium border rounded-lg appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${current.projectId ? "border-emerald-400 bg-emerald-50 text-emerald-700" : "border-gray-300 bg-white text-gray-600"
                                }`}
                        >
                            <option value="">All Projects</option>
                            {projects.map(p => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                        <svg className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                    </div>
                )}

                {/* Employee */}
                {employees.length > 0 && (
                    <div className="relative">
                        <select
                            value={current.employeeId ?? ""}
                            onChange={e => updateParam("employeeId", e.target.value)}
                            className={`pl-3 pr-8 py-1.5 text-xs font-medium border rounded-lg appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${current.employeeId ? "border-amber-400 bg-amber-50 text-amber-700" : "border-gray-300 bg-white text-gray-600"
                                }`}
                        >
                            <option value="">All Employees</option>
                            {employees.map(e => (
                                <option key={e.id} value={e.id}>{e.name}</option>
                            ))}
                        </select>
                        <svg className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                    </div>
                )}

                {/* Active filter chips */}
                <div className="flex flex-wrap gap-1.5 ml-auto items-center">
                    {isPending && (
                        <svg className="animate-spin w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                        </svg>
                    )}
                    {hasFilters && (
                        <button
                            onClick={clearAll}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-gray-500 bg-gray-100 hover:bg-red-50 hover:text-red-600 transition-colors"
                        >
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                            Clear filters
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
