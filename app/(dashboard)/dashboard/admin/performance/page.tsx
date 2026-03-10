import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { EmployeePerformanceTable, EmployeePerformanceData } from "@/components/dashboard/employee-performance-table";

export const metadata = {
    title: "Employee Performance — TaskFlow",
};

interface PageProps {
    searchParams: Promise<{ search?: string }>;
}

export default async function AdminPerformancePage({ searchParams }: PageProps) {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== Role.ADMIN) redirect("/login");

    const params = await searchParams;
    const search = params.search;

    const rawEmployeeData = await prisma.user.findMany({
        where: { 
            role: Role.EMPLOYEE, 
            isActive: true,
            createdBy: session.user.id,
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
            assignedTasks: {
                select: {
                    status: true,
                    isLate: true,
                }
            }
        }
    });

    // Format EmployeePerformanceData
    const employeePerformanceList: EmployeePerformanceData[] = rawEmployeeData.map(emp => {
        let totalTasks = 0;
        let completedTasks = 0;
        let pendingTasks = 0;
        let submittedTasks = 0;
        let lateSubmissions = 0;

        emp.assignedTasks.forEach(task => {
            totalTasks++;
            if (task.status === "APPROVED") completedTasks++;
            else if (task.status === "SUBMITTED") submittedTasks++;
            else pendingTasks++;

            if (task.isLate) lateSubmissions++;
        });

        return {
            id: emp.id,
            name: emp.name,
            email: emp.email,
            totalTasks,
            completedTasks,
            pendingTasks,
            submittedTasks,
            lateSubmissions
        };
    });

    return (
        <div className="space-y-8 animate-fade-in pb-12">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Team Performance</h1>
                <p className="text-gray-500 text-sm mt-0.5">Track and analyze productivity of employees you manage</p>
            </div>

            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-8 flex-1">
                    <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Managed Employees</p>
                        <p className="text-2xl font-bold text-gray-900">{employeePerformanceList.length}</p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Tasks Assigned</p>
                        <p className="text-2xl font-bold text-blue-600">
                            {employeePerformanceList.reduce((acc, emp) => acc + emp.totalTasks, 0)}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Tasks Completed</p>
                        <p className="text-2xl font-bold text-green-600">
                            {employeePerformanceList.reduce((acc, emp) => acc + emp.completedTasks, 0)}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Avg. Completion</p>
                        <p className="text-2xl font-bold text-amber-600">
                            {employeePerformanceList.length > 0
                                ? Math.round((employeePerformanceList.reduce((acc, emp) => acc + (emp.totalTasks > 0 ? (emp.completedTasks / emp.totalTasks) * 100 : 0), 0) / employeePerformanceList.length))
                                : 0}%
                        </p>
                    </div>
                </div>
            </div>

            <EmployeePerformanceTable data={employeePerformanceList} />
        </div>
    );
}
