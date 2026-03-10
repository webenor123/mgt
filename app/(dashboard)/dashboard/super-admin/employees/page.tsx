import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { format } from "date-fns";
import Link from "next/link";
import { CreateEmployeeForm } from "@/components/dashboard/create-employee-form";
import { ResetPasswordButton } from "@/components/dashboard/reset-password-button";
import { DeleteUserButton } from "@/components/dashboard/delete-user-button";

export const metadata = {
    title: "Manage Employees — TaskFlow",
};

interface PageProps {
    searchParams: Promise<{ action?: string; search?: string }>;
}

export default async function ManageEmployeesPage({ searchParams }: PageProps) {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== Role.SUPER_ADMIN) redirect("/login");

    const params = await searchParams;
    const isCreateAction = params.action === "create";
    const search = params.search;

    const employees = await prisma.user.findMany({
        where: { 
            role: Role.EMPLOYEE,
            ...(search ? {
                OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { email: { contains: search, mode: 'insensitive' } },
                ]
            } : {})
        },
        select: {
            id: true,
            name: true,
            email: true,
            isActive: true,
            createdAt: true,
            createdBy: true,
            _count: {
                select: { assignedTasks: true }
            }
        },
        orderBy: { createdAt: "desc" },
    });

    // Get all admins to map createdBy IDs to names
    const admins = await prisma.user.findMany({
        where: { role: { in: [Role.ADMIN, Role.SUPER_ADMIN] } },
        select: { id: true, name: true, role: true }
    });

    const adminMap = admins.reduce((acc: any, admin) => {
        acc[admin.id] = admin.name + (admin.role === Role.SUPER_ADMIN ? " (SA)" : "");
        return acc;
    }, {});

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Manage Employees</h1>
                    <p className="text-gray-500 text-sm mt-0.5">System-wide employee directory and management</p>
                </div>
                {!isCreateAction && (
                    <Link
                        href="/dashboard/super-admin/employees?action=create"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-semibold hover:bg-green-500 transition-colors shadow-sm"
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Create Employee
                    </Link>
                )}
            </div>

            {isCreateAction && (
                <div className="bg-white p-6 rounded-xl border border-green-200 shadow-sm max-w-2xl">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-bold text-green-600">Create New Employee</h2>
                        <Link href="/dashboard/super-admin/employees" className="text-gray-400 hover:text-gray-600">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </Link>
                    </div>
                    <CreateEmployeeForm />
                </div>
            )}

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            <tr>
                                <th className="px-6 py-4">Employee</th>
                                <th className="px-6 py-4">Created By</th>
                                <th className="px-6 py-4">Status</th>
                                <th className="px-6 py-4">Active Tasks</th>
                                <th className="px-6 py-4">Joined Date</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 italic">
                            {employees.map((emp) => (
                                <tr key={emp.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-700 font-bold text-xs">
                                                {emp.name.charAt(0)}
                                            </div>
                                            <div>
                                                <Link 
                                                    href={`/dashboard/super-admin/performance/${emp.id}`}
                                                    className="text-sm font-semibold text-gray-900 hover:text-blue-600 transition-colors block"
                                                    title={`View ${emp.name}'s performance history`}
                                                >
                                                    {emp.name}
                                                </Link>
                                                <p className="text-xs text-gray-500">{emp.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <p className="text-sm text-gray-600">
                                            {emp.createdBy ? (adminMap[emp.createdBy] || "Unknown Admin") : "System"}
                                        </p>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${emp.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                            {emp.isActive ? 'Active' : 'Inactive'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="text-sm text-gray-700 font-medium">
                                            {emp._count.assignedTasks}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-500">
                                        {format(new Date(emp.createdAt), "dd MMM yyyy")}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <ResetPasswordButton userId={emp.id} userName={emp.name} />
                                        <DeleteUserButton userId={emp.id} userName={emp.name} roleLabel="employee" />
                                    </td>
                                </tr>
                            ))}
                            {employees.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                                        No employees found in the system.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
