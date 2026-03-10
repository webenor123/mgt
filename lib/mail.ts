import { SESClient, SendEmailCommand } from "@aws-sdk/client-ses";

let sesClient: SESClient | null = null;

function getSesClient() {
  if (!sesClient) {
    sesClient = new SESClient({
      region: process.env.AWS_REGION || "us-east-1",
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
      },
    });
  }
  return sesClient;
}

export type EmailOptions = {
  to: string;
  subject: string;
  html: string;
};

/**
 * Sends an email using AWS SES SDK (Direct)
 */
export async function sendEmail({ to, subject, html }: EmailOptions) {
  try {
    const command = new SendEmailCommand({
      Destination: { ToAddresses: [to] },
      Message: {
        Body: {
          Html: { Data: html },
        },
        Subject: { Data: subject },
      },
      Source: `Webenor OPS <${process.env.EMAIL_FROM || "digital@webenor.com"}>`,
    });

    const info = await getSesClient().send(command);
    console.log("Email sent successfully:", info.MessageId);
    return { success: true, messageId: info.MessageId };
  } catch (error: any) {
    console.error("Failed to send email:", error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Helper to generate a priority badge for emails
 */
export function getPriorityColor(priority: string) {
  switch (priority) {
    case "URGENT": return "#ef4444";
    case "HIGH": return "#f97316";
    case "MEDIUM": return "#3b82f6";
    case "LOW": return "#10b981";
    default: return "#6b7280";
  }
}
