import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect } from "next/navigation";
import { Role } from "@prisma/client";
import { EmployeePerformanceTable, EmployeePerformanceData } from "@/components/dashboard/employee-performance-table";

export const metadata = {
    title: "Team Reports — TaskFlow",
};

interface PageProps {
    searchParams: Promise<{ search?: string }>;
}

export default async function AdminReportsPage({ searchParams }: PageProps) {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== Role.ADMIN) redirect("/login");

    const params = await searchParams;
    const search = params.search;

    const [statusStats, employeeStats, rawEmployeeData] = await Promise.all([
        prisma.task.groupBy({
            where: { assignedById: session.user.id },
            by: ['status'],
            _count: true,
        }),
        prisma.user.findMany({
            where: { 
                createdBy: session.user.id, 
                role: Role.EMPLOYEE,
                ...(search ? {
                    OR: [
                        { name: { contains: search, mode: 'insensitive' } },
                        { email: { contains: search, mode: 'insensitive' } },
                    ]
                } : {})
            },
            select: {
                name: true,
                _count: {
                    select: { assignedTasks: true }
                }
            }
        }),
        prisma.user.findMany({
            where: { 
                createdBy: session.user.id, 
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
                    where: { assignedById: session.user.id }, // Only count tasks this admin assigned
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
                <h1 className="text-2xl font-bold text-gray-900">Team Analytics</h1>
                <p className="text-gray-500 text-sm mt-0.5">Performance metrics for your team and assigned tasks</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Task Stats */}
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <h2 className="text-lg font-bold text-gray-900 mb-4">Task Completion</h2>
                    <div className="space-y-4">
                        {statusStats.map((stat) => (
                            <div key={stat.status} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <span className="text-sm font-semibold text-gray-700">{stat.status}</span>
                                <span className={`px-3 py-1 rounded-md text-sm font-bold shadow-sm ${stat.status === 'APPROVED' ? 'bg-green-100 text-green-700' :
                                    stat.status === 'PENDING' ? 'bg-gray-100 text-gray-700' :
                                        'bg-white'
                                    }`}>
                                    {stat._count}
                                </span>
                            </div>
                        ))}
                        {statusStats.length === 0 && <p className="text-center text-gray-500 py-4 italic">No tasks assigned yet.</p>}
                    </div>
                </div>

                {/* Employee Stats */}
                <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
                    <h2 className="text-lg font-bold text-gray-900 mb-4">Team Workload</h2>
                    <div className="space-y-3">
                        {employeeStats.map((emp) => (
                            <div key={emp.name} className="flex flex-col gap-1">
                                <div className="flex justify-between text-sm">
                                    <span className="font-medium text-gray-700">{emp.name}</span>
                                    <span className="text-gray-500">{emp._count.assignedTasks} active</span>
                                </div>
                                <div className="w-full bg-gray-100 rounded-full h-2">
                                    <div
                                        className="h-2 rounded-full bg-blue-500"
                                        style={{ width: `${Math.min(100, (emp._count.assignedTasks / 5) * 100)}%` }}
                                    ></div>
                                </div>
                            </div>
                        ))}
                        {employeeStats.length === 0 && <p className="text-center text-gray-500 py-4 italic">No team members added yet.</p>}
                    </div>
                </div>
            </div>

            {/* Performance Table */}
            <EmployeePerformanceTable data={employeePerformanceList} />
        </div>
    );
}
