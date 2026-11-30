import { Spectrum } from "spectrum-ts";
import { imessage } from "spectrum-ts/providers/imessage";
import { spectrumCredentials } from "./credentials";

const to = process.argv[2];
const text = process.argv.slice(3).join(" ") || "Hello";

if (!to?.startsWith("+")) {
  console.error("Usage: tsx messaging/send-once.ts +12367779901 Hello");
  process.exit(1);
}

async function main() {
  const { projectId, projectSecret } = spectrumCredentials();
  const app = await Spectrum({
    projectId,
    projectSecret,
    providers: [imessage.config()],
  });

  try {
    const platform = imessage(app);
    const user = await platform.user(to);
    const space = await platform.space.create(user);
    await space.send(text);
    console.log(`Sent to ${to}`);
  } finally {
    await app.stop();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
