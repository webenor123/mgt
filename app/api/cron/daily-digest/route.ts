import { prisma } from "@/lib/db";
import { sendEmail, getPriorityColor } from "@/lib/mail";
import { startOfDay, endOfDay, format } from "date-fns";
import { NextResponse } from "next/server";

/**
 * GET /api/cron/daily-digest
 * Triggered by a cron job at 10 AM daily to notify employees of today's tasks.
 */
export async function GET(req: Request) {
    try {
        const now = new Date();
        const todayStart = startOfDay(now);
        const todayEnd = endOfDay(now);

        // Fetch all active employees with their tasks due today
        const employees = await prisma.user.findMany({
            where: { role: "EMPLOYEE", isActive: true },
            select: {
                id: true,
                name: true,
                email: true,
                assignedTasks: {
                    where: {
                        status: { not: "APPROVED" },
                        dueDate: {
                            gte: todayStart,
                            lte: todayEnd,
                        }
                    },
                    select: {
                        id: true,
                        title: true,
                        priority: true,
                        dueDate: true,
                    },
                    orderBy: { priority: 'desc' } // Note: This might not work perfectly with Enum, but helps
                }
            }
        });

        let sentCount = 0;

        for (const emp of employees) {
            if (emp.assignedTasks.length === 0) continue;

            const tasksHtml = emp.assignedTasks.map(task => `
                <div style="margin-bottom: 12px; padding: 12px; background: #f8fafc; border-radius: 8px; border-left: 4px solid ${getPriorityColor(task.priority)};">
                    <p style="margin: 0; font-weight: 600; color: #1e293b;">${task.title}</p>
                    <div style="margin-top: 4px; display: flex; align-items: center; gap: 8px;">
                        <span style="font-size: 11px; font-weight: 700; color: white; background: ${getPriorityColor(task.priority)}; padding: 2px 6px; border-radius: 4px; text-transform: uppercase;">
                            ${task.priority}
                        </span>
                        <span style="font-size: 11px; color: #64748b;">Due: ${format(new Date(task.dueDate), "hh:mm a")}</span>
                    </div>
                </div>
            `).join("");

            await sendEmail({
                to: emp.email,
                subject: `☀️ Today's Task Briefing — ${format(now, "MMM dd, yyyy")}`,
                html: `
                    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; border: 1px solid #e2e8f0; border-radius: 16px;">
                        <div style="margin-bottom: 24px; text-align: center;">
                            <div style="display: inline-block; padding: 8px 16px; background: #eff6ff; border-radius: 999px; color: #2563eb; font-size: 12px; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 12px;">
                                Daily Digest
                            </div>
                            <h1 style="margin: 0; color: #0f172a; font-size: 24px; font-weight: 800;">Good Morning, ${emp.name.split(' ')[0]}!</h1>
                            <p style="margin: 8px 0 0; color: #64748b; font-size: 15px;">You have ${emp.assignedTasks.length} task${emp.assignedTasks.length > 1 ? 's' : ''} scheduled for today.</p>
                        </div>

                        <div style="margin-bottom: 32px;">
                            ${tasksHtml}
                        </div>

                        <div style="text-align: center;">
                            <a href="${process.env.NEXTAUTH_URL}/tasks" style="display: inline-block; background: #2563eb; color: white; padding: 12px 32px; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 15px; box-shadow: 0 4px 6px -1px rgba(37, 99, 235, 0.2);"> Go to My Dashboard</a>
                        </div>

                        <div style="margin-top: 40px; padding-top: 24px; border-top: 1px solid #f1f5f9; text-align: center;">
                            <p style="margin: 0; font-size: 12px; color: #94a3b8;">
                                Sent with ❤️ from TaskFlow<br/>
                                © ${new Date().getFullYear()} TaskFlow Inc.
                            </p>
                        </div>
                    </div>
                `
            });
            sentCount++;
        }

        return NextResponse.json({ 
            success: true, 
            message: `Processed ${employees.length} employees, sent ${sentCount} digest emails.` 
        });

    } catch (error: any) {
        console.error("Daily digest failure:", error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
