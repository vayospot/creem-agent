import * as dotenv from "dotenv";
dotenv.config();

import { startWebhookServer } from "./relay/server";

async function main() {
  console.log("");
  console.log("╔═══════════════════════════════════════════╗");
  console.log("║          Creem Agent Starting             ║");
  console.log("║   Your full-time Creem store worker       ║");
  console.log("╚═══════════════════════════════════════════╝");
  console.log("");
  console.log(
    `Mode: ${process.env.CREEM_ENV === "live" ? "🟢 LIVE" : "🟡 TEST"}`,
  );
  console.log(`Webhook relay: port ${process.env.RELAY_PORT || 3001}`);
  console.log("");

  await startWebhookServer();
}

main().catch((error) => {
  if (error.code !== "EADDRINUSE") {
    console.error("Fatal error starting Creem agent:", error);
  }
  process.exit(1);
});
