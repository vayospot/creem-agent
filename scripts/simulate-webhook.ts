import crypto from "crypto";
import dotenv from "dotenv";
import path from "path";

// Securely resolve .env path relative to this script
dotenv.config({ path: path.join(__dirname, "../.env") });

const RELAY_URL = "http://localhost:3001/webhook/creem";
const SECRET = process.env.CREEM_WEBHOOK_SECRET || "whsec_demo_secret";

const fakeEvent = {
  id: `evt_demo_${Date.now()}`,
  eventType: "subscription.canceled",
  created_at: Date.now(),
  object: {
    id: "sub_demo_123",
    status: "canceled",
    product: {
      id: "prod_pro_plan",
      name: "Pro Plan",
      price: 2900,
    },
    customer: {
      id: "cust_demo_456",
      email: "churning.customer@example.com",
      name: "John Doe",
    },
  },
};

const payloadString = JSON.stringify(fakeEvent);

// Calculate HMAC-SHA256 signature just like Creem does
const signature = crypto
  .createHmac("sha256", SECRET)
  .update(payloadString)
  .digest("hex");

async function runDemo() {
  console.log("🚀 Firing simulated Churn webhook at Relay Server...");
  try {
    const response = await fetch(RELAY_URL, {
      method: "POST",
      body: payloadString,
      headers: {
        "Content-Type": "application/json",
        "creem-signature": signature,
      },
    });
    const data = await response.text();
    console.log("✅ Response from Relay:", data);
    console.log("👀 Check your Discord channel to see Alfred react!");
  } catch (error: any) {
    console.error("❌ Failed to send webhook:", error.message);
  }
}

runDemo();
