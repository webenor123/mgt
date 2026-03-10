
import { sendEmail } from "../lib/mail";
import * as dotenv from "dotenv";
import path from "path";

// Load .env file
dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function testEmail() {
  console.log("🚀 Starting Email Test...");
  console.log("Using Region:", process.env.AWS_REGION);
  console.log("Sending from:", process.env.EMAIL_FROM);

  const result = await sendEmail({
    to: "aman@webenor.co", 
    subject: "TaskFlow SES Test ✔",
    html: `
      <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
        <h1 style="color: #3b82f6;">Configuration Successful!</h1>
        <p>This is a test email from your **Task Management System** via AWS SES.</p>
        <p>If you received this, your environment variables are correctly configured.</p>
        <hr/>
        <p style="font-size: 12px; color: #666;">Timestamp: ${new Date().toLocaleString()}</p>
      </div>
    `,
  });

  if (result.success) {
    console.log("✅ SUCCESS! Email sent. Message ID:", result.messageId);
  } else {
    console.log("❌ FAILED!");
    console.error(result.error);
  }
}

testEmail();
