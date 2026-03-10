
import { SES, SendEmailCommand } from "@aws-sdk/client-ses";
import * as dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function sendDirectSES() {
  const ses = new SES({
    region: process.env.AWS_REGION || "us-east-1",
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  });

  const command = new SendEmailCommand({
    Destination: { ToAddresses: [process.env.EMAIL_FROM!] },
    Message: {
      Body: {
        Html: { Data: "<h1>SES Direct Test</h1><p>If you see this, SES sending works without Nodemailer.</p>" },
      },
      Subject: { Data: "SDK Direct Test" },
    },
    Source: process.env.EMAIL_FROM!,
  });

  try {
    const response = await ses.send(command);
    console.log("✅ SDK Send Success:", response.MessageId);
  } catch (err: any) {
    console.error("❌ SDK Send Failed:");
    console.error(err.message);
  }
}

sendDirectSES();
