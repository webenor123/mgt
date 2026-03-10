import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/mail";
import { startOfWeek, endOfWeek, subWeeks, format } from "date-fns";
import { NextResponse } from "next/server";
import { Role, TaskStatus } from "@prisma/client";

/**
 * GET /api/cron/weekly-summary
 * Triggered every Monday 9 AM.
 * Sends a summary of team performance from the previous week to Admins.
 */
export async function GET(req: Request) {
    try {
        const lastWeekDate = subWeeks(new Date(), 1);
        const startOfLastWeek = startOfWeek(lastWeekDate, { weekStartsOn: 1 }); // Monday
        const endOfLastWeek = endOfWeek(lastWeekDate, { weekStartsOn: 1 }); // Sunday

        // Fetch all Admins and Super Admins
        const admins = await prisma.user.findMany({
            where: { 
                role: { in: [Role.ADMIN, Role.SUPER_ADMIN] },
                isActive: true 
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
            }
        });

        for (const admin of admins) {
            // For a Super Admin, we could show system-wide stats. 
            // For an Admin, we show stats for tasks they assigned.
            
            const tasks = await prisma.task.findMany({
                where: {
                    ...(admin.role === Role.ADMIN ? { assignedById: admin.id } : {}),
                    createdAt: {
                        gte: startOfLastWeek,
                        lte: endOfLastWeek,
                    }
                },
                select: {
                    status: true,
                    isLate: true,
                }
            });

            if (tasks.length === 0) continue;

            const total = tasks.length;
            const completed = tasks.filter(t => t.status === TaskStatus.APPROVED).length;
            const pending = tasks.filter(t => ([TaskStatus.PENDING, TaskStatus.IN_PROGRESS] as TaskStatus[]).includes(t.status)).length;
            const submitted = tasks.filter(t => t.status === TaskStatus.SUBMITTED).length;
            const rejected = tasks.filter(t => t.status === TaskStatus.REJECTED).length;
            const late = tasks.filter(t => t.isLate).length;
            const completionRate = Math.round((completed / total) * 100);

            await sendEmail({
                to: admin.email,
                subject: `📊 Weekly Performance Summary: ${format(startOfLastWeek, "MMM dd")} - ${format(endOfLastWeek, "MMM dd")}`,
                html: `
                    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; border: 1px solid #e2e8f0; border-radius: 16px;">
                        <h1 style="color: #0f172a; font-size: 20px; font-weight: 800; margin-bottom: 8px;">Weekly Team Report</h1>
                        <p style="color: #64748b; font-size: 14px; margin-bottom: 24px;">Here is how your team performed last week.</p>

                        <div style="grid-template-columns: 1fr 1fr; display: grid; gap: 16px; margin-bottom: 32px;">
                            <div style="background: #f8fafc; padding: 16px; border-radius: 12px; text-align: center;">
                                <p style="margin: 0; font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: 700;">Total Tasks</p>
                                <p style="margin: 4px 0 0; font-size: 24px; font-weight: 800; color: #1e293b;">${total}</p>
                            </div>
                            <div style="background: #f0fdf4; padding: 16px; border-radius: 12px; text-align: center;">
                                <p style="margin: 0; font-size: 11px; text-transform: uppercase; color: #166534; font-weight: 700;">Completed</p>
                                <p style="margin: 4px 0 0; font-size: 24px; font-weight: 800; color: #15803d;">${completed}</p>
                            </div>
                            <div style="background: #eff6ff; padding: 16px; border-radius: 12px; text-align: center;">
                                <p style="margin: 0; font-size: 11px; text-transform: uppercase; color: #1e40af; font-weight: 700;">Pending</p>
                                <p style="margin: 4px 0 0; font-size: 24px; font-weight: 800; color: #1d4ed8;">${pending}</p>
                            </div>
                            <div style="background: #fff7ed; padding: 16px; border-radius: 12px; text-align: center;">
                                <p style="margin: 0; font-size: 11px; text-transform: uppercase; color: #9a3412; font-weight: 700;">Late</p>
                                <p style="margin: 4px 0 0; font-size: 24px; font-weight: 800; color: #c2410c;">${late}</p>
                            </div>
                        </div>

                        <div style="background: #1e293b; padding: 24px; border-radius: 12px; color: white; margin-bottom: 32px; text-align: center;">
                            <p style="margin: 0; font-size: 13px; opacity: 0.8;">Team Completion Rate</p>
                            <p style="margin: 8px 0 0; font-size: 40px; font-weight: 800;">${completionRate}%</p>
                        </div>

                        <div style="text-align: center;">
                            <a href="${process.env.NEXTAUTH_URL}/dashboard/${admin.role.toLowerCase().replace('_', '-')}/reports" style="display: inline-block; background: #2563eb; color: white; padding: 12px 32px; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 15px;">View Detailed Reports</a>
                        </div>
                    </div>
                `
            });
        }

        return NextResponse.json({ success: true, message: `Sent weekly summaries to ${admins.length} admins.` });
    } catch (error: any) {
        console.error("Weekly summary fail:", error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
