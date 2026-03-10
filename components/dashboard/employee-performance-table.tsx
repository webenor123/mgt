"use client";

import React from "react";
import { useRouter } from "next/navigation";

export interface EmployeePerformanceData {
    id: string;
    name: string;
    email: string;
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
    submittedTasks: number;
    lateSubmissions: number;
}

export function EmployeePerformanceTable({ data }: { data: EmployeePerformanceData[] }) {
    const router = useRouter();

    if (!data || data.length === 0) {
        return (
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm mt-8">
                <h2 className="text-lg font-bold text-gray-900 mb-4">Employee Performance</h2>
                <p className="text-gray-500 italic">No employee performance data available.</p>
            </div>
        );
    }

    const handleRowClick = (employeeId: string) => {
        // Determine the base path from the current URL to keep the user in the right context
        const basePath = window.location.pathname.includes('super-admin')
            ? '/dashboard/super-admin/performance'
            : '/dashboard/admin/performance';

        router.push(`${basePath}/${employeeId}`);
    };

    return (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden mt-8 animate-fade-in">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <div>
                    <h2 className="text-lg font-bold text-gray-900">Employee Performance</h2>
                    <p className="text-sm text-gray-500 mt-1">Detailed breakdown of task progress and completion rates. Click on an employee to view their tasks.</p>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        <tr>
                            <th className="px-6 py-4">Employee</th>
                            <th className="px-6 py-4 text-center">Total Tasks</th>
                            <th className="px-6 py-4 text-center">Completed</th>
                            <th className="px-6 py-4 text-center">Pending/Progress</th>
                            <th className="px-6 py-4 text-center">Awaiting Review</th>
                            <th className="px-6 py-4 text-center text-red-600">Late Submissions</th>
                            <th className="px-6 py-4 text-right">Completion Rate</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 italic">
                        {data.map((emp) => {
                            const completionRate = emp.totalTasks > 0
                                ? Math.round((emp.completedTasks / emp.totalTasks) * 100)
                                : 0;

                            return (
                                <tr
                                    key={emp.id}
                                    onClick={() => handleRowClick(emp.id)}
                                    className="hover:bg-blue-50/50 cursor-pointer transition-colors group"
                                    title={`View tasks for ${emp.name}`}
                                >
                                    <td className="px-6 py-4">
                                        <p className="font-semibold text-gray-900 group-hover:text-blue-700 transition-colors">{emp.name}</p>
                                        <p className="text-xs text-gray-500 not-italic">{emp.email}</p>
                                    </td>
                                    <td className="px-6 py-4 text-center font-medium text-gray-700">
                                        {emp.totalTasks}
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-green-50 text-green-700">
                                            {emp.completedTasks}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700">
                                            {emp.pendingTasks}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        {emp.submittedTasks > 0 ? (
                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700">
                                                {emp.submittedTasks}
                                            </span>
                                        ) : (
                                            <span className="text-gray-400">0</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-center font-medium">
                                        {emp.lateSubmissions > 0 ? (
                                            <span className="inline-flex items-center gap-1 bg-red-50 text-red-700 px-2.5 py-0.5 rounded-full text-xs font-bold">
                                                {emp.lateSubmissions}
                                            </span>
                                        ) : (
                                            <span className="text-gray-400">0</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <div className="w-20 bg-gray-100 rounded-full h-2">
                                                <div
                                                    className={`h-2 rounded-full ${completionRate >= 80 ? 'bg-emerald-500' : completionRate >= 50 ? 'bg-amber-400' : 'bg-red-500'}`}
                                                    style={{ width: `${completionRate}%` }}
                                                ></div>
                                            </div>
                                            <span className="text-xs font-bold text-gray-700 min-w-[32px]">{completionRate}%</span>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
