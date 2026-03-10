import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { format } from "date-fns";
import Link from "next/link";
import { CreateAdminForm } from "@/components/dashboard/create-admin-form";
import { ResetPasswordButton } from "@/components/dashboard/reset-password-button";
import { DeleteUserButton } from "@/components/dashboard/delete-user-button";

export const metadata = {
    title: "Manage Admins — TaskFlow",
};

interface PageProps {
    searchParams: Promise<{ action?: string; search?: string }>;
}

export default async function ManageAdminsPage({ searchParams }: PageProps) {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== Role.SUPER_ADMIN) redirect("/login");

    const params = await searchParams;
    const isCreateAction = params.action === "create";
    const search = params.search;

    const admins = await prisma.user.findMany({
        where: { 
            role: Role.ADMIN,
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
            _count: {
                select: { createdTasks: true }
            }
        },
        orderBy: { createdAt: "desc" },
    });

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Manage Admins</h1>
                    <p className="text-gray-500 text-sm mt-0.5">Create and manage administrative accounts</p>
                </div>
                {!isCreateAction && (
                    <Link
                        href="/dashboard/super-admin/admins?action=create"
                        className="inline-flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-semibold hover:bg-purple-500 transition-colors shadow-sm"
                    >
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Create Admin
                    </Link>
                )}
            </div>

            {isCreateAction && (
                <div className="bg-white p-6 rounded-xl border border-purple-200 shadow-sm max-w-2xl">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-bold text-purple-600">Create New Admin Account</h2>
                        <Link href="/dashboard/super-admin/admins" className="text-gray-400 hover:text-gray-600">
                            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </Link>
                    </div>
                    <CreateAdminForm />
                </div>
            )}

            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <table className="w-full text-left">
                    <thead className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        <tr>
                            <th className="px-6 py-4">Admin Name</th>
                            <th className="px-6 py-4">Email</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4">Tasks Created</th>
                            <th className="px-6 py-4">Joined Date</th>
                            <th className="px-6 py-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 italic">
                        {admins.map((admin) => (
                            <tr key={admin.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4">
                                    <p className="text-sm font-semibold text-gray-900 underline">{admin.name}</p>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-600">{admin.email}</td>
                                <td className="px-6 py-4">
                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${admin.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                        {admin.isActive ? 'Active' : 'Inactive'}
                                    </span>
                                </td>
                                <td className="px-6 py-4">
                                    <span className="text-sm text-gray-700 font-medium">
                                        {admin._count.createdTasks}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-sm text-gray-500">
                                    {format(new Date(admin.createdAt), "dd MMM yyyy")}
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <ResetPasswordButton userId={admin.id} userName={admin.name} />
                                    <DeleteUserButton userId={admin.id} userName={admin.name} roleLabel="admin" />
                                </td>
                            </tr>
                        ))}
                        {admins.length === 0 && (
                            <tr>
                                <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                                    No administrative accounts found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
