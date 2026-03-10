
import { sendEmail } from "../lib/mail";
import * as dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function compareTest() {
  const sender = process.env.EMAIL_FROM!;
  const target = "aman@webenor.com";

  console.log(`1. Sending to Sender (${sender})...`);
  const res1 = await sendEmail({
    to: sender,
    subject: "Test A: Verified Sender Check",
    html: "<h1>Test A</h1><p>If you see this, SES sending is working for verified addresses.</p>"
  });
  console.log(res1.success ? "✅ A Sent" : "❌ A Failed");

  console.log(`\n2. Sending to Target (${target})...`);
  const res2 = await sendEmail({
    to: target,
    subject: "Test B: External Target Check",
    html: "<h1>Test B</h1><p>If you see this, your SES account is likely in PRODUCTION mode.</p>"
  });
  console.log(res2.success ? "✅ B Sent" : "❌ B Failed");
}

compareTest();
