import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { EmployeePerformanceTable, EmployeePerformanceData } from "@/components/dashboard/employee-performance-table";

export const metadata = {
    title: "System Reports — TaskFlow",
};

interface PageProps {
    searchParams: Promise<{ search?: string }>;
}

export default async function SuperAdminReportsPage({ searchParams }: PageProps) {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== Role.SUPER_ADMIN) redirect("/login");

    const params = await searchParams;
    const search = params.search;

    const [taskStats, userStats, rawEmployeeData] = await Promise.all([
        prisma.task.groupBy({
            by: ['status'],
            _count: true,
        }),
        prisma.user.groupBy({
            by: ['role'],
            _count: true,
        }),
        prisma.user.findMany({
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
                assignedTasks: {
                    select: {
                        status: true,
                        isLate: true,
                    }
                }
            }
        })
    ]);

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
            else pendingTasks++; // PENDING, IN_PROGRESS, REJECTED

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
                <h1 className="text-2xl font-bold text-gray-900">System Reports</h1>
                <p className="text-gray-500 text-sm mt-0.5">Comprehensive analytics and system performance</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Task Distribution */}
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <h2 className="text-lg font-bold text-gray-900 mb-4">Task Status Distribution</h2>
                    <div className="space-y-4">
                        {taskStats.map((stat) => (
                            <div key={stat.status} className="space-y-1">
                                <div className="flex justify-between text-sm">
                                    <span className="font-medium text-gray-700">{stat.status}</span>
                                    <span className="text-gray-500">{stat._count} tasks</span>
                                </div>
                                <div className="w-full bg-gray-100 rounded-full h-2">
                                    <div
                                        className={`h-2 rounded-full ${stat.status === 'APPROVED' ? 'bg-green-500' :
                                            stat.status === 'REJECTED' ? 'bg-red-500' :
                                                stat.status === 'SUBMITTED' ? 'bg-amber-500' :
                                                    'bg-blue-500'
                                            }`}
                                        style={{ width: `${Math.min(100, (stat._count / 20) * 100)}%` }} // Scaled roughly
                                    ></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* User Distribution */}
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <h2 className="text-lg font-bold text-gray-900 mb-4">User Role Distribution</h2>
                    <div className="space-y-4">
                        {userStats.map((stat) => (
                            <div key={stat.role} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100 hover:bg-gray-100 transition-colors">
                                <span className="text-sm font-semibold text-gray-700">{stat.role.replace("_", " ")}</span>
                                <span className="px-3 py-1 bg-white border border-gray-200 rounded-md text-sm font-bold shadow-sm text-blue-600">
                                    {stat._count}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Performance Table */}
            <EmployeePerformanceTable data={employeePerformanceList} />
        </div>
    );
}
