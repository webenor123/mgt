import { sendEmail } from "./mail";

interface WelcomeEmailData {
  to: string;
  name: string;
  email: string;
  temporaryPassword: string;
  role: string;
}

interface TaskNotificationData {
  to: string;
  recipientName: string;
  taskTitle: string;
  taskId: string;
  assigner?: string;
  employeeName?: string;
  dueDate?: string;
  action?: "assigned" | "submitted" | "approved" | "rejected";
  reason?: string;
}

const APP_URL = process.env.NEXTAUTH_URL || "http://localhost:3000";

/**
 * Sends a welcome email to a newly created user.
 */
export async function sendWelcomeEmail({
  to,
  name,
  email,
  temporaryPassword,
  role,
}: WelcomeEmailData): Promise<void> {
  await sendEmail({
    to,
    subject: "Welcome to TaskFlow - Your Login Credentials",
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #2563eb;">Welcome to TaskFlow</h2>
        <p>Hi <strong>${name}</strong>,</p>
        <p>Your account has been created with the role of <strong>${role.replace('_', ' ')}</strong>.</p>
        <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
          <p><strong>Email:</strong> ${email}</p>
          <p><strong>Temporary Password:</strong> <code style="background: #e5e7eb; padding: 4px 8px; border-radius: 4px;">${temporaryPassword}</code></p>
        </div>
        <p>⚠️ <strong>You must change your password on your first login.</strong></p>
        <a href="${APP_URL}/login" style="background: #2563eb; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; display: inline-block; margin-top: 8px; font-weight: 600;">
          Login Now
        </a>
        <p style="color: #6b7280; font-size: 13px; margin-top: 24px;">If you did not expect this email, please contact your administrator.</p>
      </div>
    `,
  });
}

/**
 * Sends notification emails for task status changes and assignments.
 */
export async function sendTaskNotificationEmail({
  to,
  recipientName,
  taskTitle,
  taskId,
  assigner,
  employeeName,
  dueDate,
  action,
  reason,
}: TaskNotificationData): Promise<void> {
  const taskUrl = `${APP_URL}/tasks/${taskId}`;
  const subjects: Record<string, string> = {
    assigned: `New Task Assigned: ${taskTitle}`,
    submitted: `Task Submitted for Review: ${taskTitle}`,
    approved: `Task Approved: ${taskTitle}`,
    rejected: `Task Rejected: ${taskTitle}`,
  };

  const messages: Record<string, string> = {
    assigned: `<p>A new task has been assigned to you by <strong>${assigner}</strong>.</p><p><strong>Due Date:</strong> ${dueDate}</p>`,
    submitted: `<p><strong>${employeeName || 'An employee'}</strong> has submitted the task <strong>${taskTitle}</strong> for review.</p>`,
    approved: `<p>Great news! Your task <strong>${taskTitle}</strong> has been <span style="color: #16a34a; font-weight: bold;">approved</span>.</p>`,
    rejected: `<p>Your task <strong>${taskTitle}</strong> has been <span style="color: #dc2626; font-weight: bold;">rejected</span>.</p>${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ""}`,
  };

  await sendEmail({
    to,
    subject: subjects[action || "assigned"],
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #2563eb;">TaskFlow Notification</h2>
        <p>Hi <strong>${recipientName}</strong>,</p>
        ${messages[action || "assigned"]}
        <a href="${taskUrl}" style="background: #2563eb; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; display: inline-block; margin-top: 12px; font-weight: 600;">
          View Task
        </a>
        <p style="margin-top: 24px; color: #9ca3af; font-size: 11px;">This is an automated message from your TaskFlow workspace.</p>
      </div>
    `,
  });
}

/**
 * Sends a deadline reminder email when a task is due soon.
 */
export async function sendDeadlineReminderEmail({
  to,
  recipientName,
  taskTitle,
  taskId,
  dueDate,
}: {
  to: string;
  recipientName: string;
  taskTitle: string;
  taskId: string;
  dueDate: string;
}): Promise<void> {
  const taskUrl = `${APP_URL}/tasks/${taskId}`;
  await sendEmail({
    to,
    subject: `⏰ Deadline Reminder: ${taskTitle} is due soon`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">
        <h2 style="color: #f59e0b;">⏰ Deadline Approaching</h2>
        <p>Hi <strong>${recipientName}</strong>,</p>
        <p>This is a reminder that your task <strong>${taskTitle}</strong> is due on <strong>${dueDate}</strong>.</p>
        <a href="${taskUrl}" style="background: #f59e0b; color: white; padding: 12px 24px; border-radius: 6px; text-decoration: none; display: inline-block; margin-top: 8px; font-weight: 600;">
          Complete Task
        </a>
      </div>
    `,
  });
}
