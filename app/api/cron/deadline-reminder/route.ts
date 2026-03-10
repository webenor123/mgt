import { prisma } from "@/lib/db";
import { sendEmail, getPriorityColor } from "@/lib/mail";
import { addHours, format } from "date-fns";
import { NextResponse } from "next/server";
import { TaskStatus, Priority } from "@prisma/client";

/**
 * GET /api/cron/deadline-reminder
 * Triggered hourly.
 * Sends a reminder for HIGH/URGENT tasks due in approximately 24 hours.
 */
export async function GET(req: Request) {
    try {
        const now = new Date();
        const tomorrow = addHours(now, 24);
        const tomorrowMinus1 = addHours(now, 23);

        // Find tasks due in the next 23-24 hour window
        const urgentTasks = await prisma.task.findMany({
            where: {
                status: { in: [TaskStatus.PENDING, TaskStatus.IN_PROGRESS] },
                priority: { in: [Priority.HIGH, Priority.URGENT] },
                dueDate: {
                    gte: tomorrowMinus1,
                    lte: tomorrow,
                }
            },
            include: {
                assignedTo: { select: { name: true, email: true } }
            }
        });

        for (const task of urgentTasks) {
            await sendEmail({
                to: task.assignedTo.email,
                subject: `⚠️ Urgent: Task "${task.title}" is due in 24 hours`,
                html: `
                    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; border: 2px solid #fee2e2; border-radius: 16px;">
                        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 20px;">
                            <span style="background: #ef4444; color: white; padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 800; text-transform: uppercase;">
                                ${task.priority} Priority
                            </span>
                        </div>
                        
                        <h2 style="color: #111827; font-size: 20px; font-weight: 800; margin: 0 0 12px;">Final 24-Hour Warning</h2>
                        <p style="color: #4b5563; font-size: 15px; line-height: 24px;">
                            Hi ${task.assignedTo.name.split(' ')[0]}, this is a final reminder that the task <strong>"${task.title}"</strong> is due tomorrow, <strong>${format(task.dueDate, "MMMM dd, hh:mm a")}</strong>.
                        </p>

                        <div style="background: #fef2f2; border: 1px solid #fee2e2; padding: 16px; border-radius: 12px; margin: 24px 0;">
                             <p style="margin: 0; font-size: 14px; color: #991b1b; font-weight: 600;">Action Required:</p>
                             <p style="margin: 4px 0 0; font-size: 14px; color: #b91c1c;">Please ensure this task is submitted for review before the deadline to avoid late markers.</p>
                        </div>

                        <a href="${process.env.NEXTAUTH_URL}/tasks/${task.id}" style="display: inline-block; background: #111827; color: white; padding: 12px 32px; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 15px;">Open Task Brief</a>
                    </div>
                `
            });
        }

        return NextResponse.json({ success: true, message: `Sent final warnings for ${urgentTasks.length} urgent tasks.` });
    } catch (error: any) {
        console.error("Deadline reminder fail:", error);
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }
}
