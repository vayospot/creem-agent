import express from "express";
import crypto from "crypto";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(__dirname, "../.env") });

const app = express();
const PORT = process.env.RELAY_PORT || 3001;

// Event Deduplication
const processedEvents = new Map<string, number>();
const EVENT_EXPIRY_MS = 24 * 60 * 60 * 1000;

app.use("/webhook/creem", express.raw({ type: "application/json" }));

function verifySignature(
  rawBody: Buffer,
  signature: string,
  secret: string,
): boolean {
  const computed = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");
  try {
    return crypto.timingSafeEqual(
      Buffer.from(computed, "hex"),
      Buffer.from(signature, "hex"),
    );
  } catch {
    return false;
  }
}

async function sendToOpenClaw(payload: any, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try {
      // Small delay to let hook session initialize
      await new Promise((resolve) => setTimeout(resolve, 800));

      const response = await fetch("http://127.0.0.1:18789/hooks/agent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.LOCAL_WEBHOOK_SECRET}`,
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        console.log(`🚀 [Relay] Successfully delivered to Discord`);
        return true;
      }
    } catch (err) {
      console.warn(`⚠️ [Relay] Delivery attempt ${i + 1} failed, retrying...`);
    }
    await new Promise((resolve) => setTimeout(resolve, 1000)); // wait 1s before retry
  }
  console.error(`❌ [Relay] Failed to deliver after ${retries} attempts`);
  return false;
}

app.post("/webhook/creem", async (req, res) => {
  const signature = req.headers["creem-signature"] as string;
  const rawBody = req.body as Buffer;

  if (!signature) return res.status(401).json({ error: "Missing signature" });

  const isValid = verifySignature(
    rawBody,
    signature,
    process.env.CREEM_WEBHOOK_SECRET!,
  );
  if (!isValid) return res.status(401).json({ error: "Invalid signature" });

  const event = JSON.parse(rawBody.toString("utf-8"));

  // Deduplication
  const eventId = event.id;
  if (eventId && processedEvents.has(eventId)) {
    console.log(`♻️ [Relay] Duplicate event ${eventId} skipped`);
    return res.status(200).json({ received: true, skipped: true });
  }
  if (eventId) processedEvents.set(eventId, Date.now());

  console.log(`✅ [Relay] Verified Creem Event: ${event.eventType}`);

  const eventType = event.eventType || "unknown";
  const object = event.object || {};
  const customerEmail = object.customer?.email || "unknown";
  const productName = object.product?.name || "unknown";
  const subscriptionId = object.id || "unknown";

  let message = `INCOMING CREEM EVENT\n`;
  message += `Type: ${eventType}\n`;
  message += `Customer: ${customerEmail}\n`;
  message += `Product: ${productName}\n`;
  message += `Subscription: ${subscriptionId}\n`;
  message += `\nFull payload: ${JSON.stringify(object, null, 2)}`;
  message += `\n\nTask: Analyze this event and take action.\n`;
  message += `- If 'subscription.canceled': Use curl to create a 20% winback discount, then alert in Discord with the code and draft a win-back email.\n`;
  message += `- If 'subscription.past_due': Use 'creem customers billing <customerId>' to generate a portal link, then alert in Discord with the link and draft a dunning email.\n`;
  message += `- For anything else: provide a brief summary.`;

  const payload = {
    message,
    name: "Creem",
    deliver: true,
    channel: "discord",
    to: process.env.DISCORD_CHANNEL_ID, // ← THIS IS THE KEY
  };

  await sendToOpenClaw(payload);

  res.status(200).json({ received: true });
});

export function startWebhookServer() {
  return new Promise<void>((resolve, reject) => {
    const server = app.listen(PORT, () => {
      console.log(
        `🛡️ Creem Security Relay running on http://localhost:${PORT}`,
      );
      console.log(`➡️ Forwarding verified events to OpenClaw Gateway.`);
      resolve();
    });

    server.on("error", (error: any) => {
      if (error.code === "EADDRINUSE") {
        console.error(
          `\n❌ Port ${PORT} is already in use. Run: npx kill-port ${PORT}`,
        );
      }
      reject(error);
    });
  });
}
