import { handleMessage } from "./agent";
import { listenBlueBubbles } from "./server";
import { recordConsent } from "./consent";
import { spectrumCredentials } from "./credentials";
import { rememberMessage } from "./dedupe";
import { readInbound, shouldReply } from "./inbound";
import { sendReminder } from "./reminders";
import { startScheduler } from "./scheduler";
import { openStore } from "./store";

const RETRY_MS = [1_000, 2_000, 5_000, 15_000, 30_000];

function provider(): "bluebubbles" | "photon" {
  return process.env.MESSAGING_PROVIDER === "photon" ? "photon" : "bluebubbles";
}

async function listenPhoton() {
  const { Spectrum } = await import("spectrum-ts");
  const { imessage } = await import("spectrum-ts/providers/imessage");
  const { projectId, projectSecret } = spectrumCredentials();
  const store = await openStore();
  const app = await Spectrum({
    projectId,
    projectSecret,
    providers: [imessage.config()],
  });
  const platform = imessage(app);
  startScheduler(store, {
    send: (senderId, text) => sendReminder(platform, senderId, text),
  });

  const shutdown = async () => {
    await app.stop();
    process.exit(0);
  };
  process.once("SIGINT", () => void shutdown());
  process.once("SIGTERM", () => void shutdown());
  console.log("Nomi is online on Photon.");

  for await (const [space, message] of app.messages) {
    if (!shouldReply(message)) continue;
    if (!rememberMessage(message.id)) continue;
    const senderId = message.sender?.id;
    if (!senderId) continue;
    try {
      const inbound = await readInbound(message.content);
      recordConsent(senderId);
      await space.responding(async () => {
        const reply = await handleMessage(store, senderId, inbound);
        if (reply) await message.reply(reply);
      });
    } catch (error) {
      console.error(`[nomi] failed to handle ${message.id}`, error);
    }
  }
}

async function main() {
  if (provider() === "bluebubbles") {
    const store = await openStore();
    await listenBlueBubbles(store);
    return;
  }
  for (let attempt = 0; ; attempt++) {
    try {
      await listenPhoton();
      return;
    } catch (error) {
      const wait = RETRY_MS[Math.min(attempt, RETRY_MS.length - 1)];
      console.error(`[nomi] connection lost, retrying in ${wait}ms`, error);
      await new Promise((resolve) => setTimeout(resolve, wait));
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
