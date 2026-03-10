
import { SES } from "@aws-sdk/client-ses";
import * as dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

async function checkConfig() {
  try {
    console.log("Checking AWS Config...");
    const ses = new SES({
      region: process.env.AWS_REGION || "us-east-1",
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || "MISSING",
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || "MISSING",
      },
    });
    console.log("Client initialized.");
    
    // Try a simple list command - just to check connectivity/creds
    const identities = await ses.listIdentities({});
    console.log("Identities found:", identities.Identities?.length);
    console.log("✅ AWS Connectivity OK.");
  } catch (err: any) {
    console.error("❌ AWS Config/Connectivity Error:");
    console.error(err.message);
    if (err.stack) console.error(err.stack);
  }
}

checkConfig();
