import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { randomUUID } from "node:crypto";
import { handleMessage } from "./agent";
import { getAttachment, sendMessage, startTyping, stopTyping, testConnection } from "./bluebubbles";
import { recordConsent } from "./consent";
import { templates } from "./conversationTemplates";
import { isCancelRequest, isRecipeRequest } from "./recipe-library";
import { startScheduler } from "./scheduler";
import type { Store } from "./store";
import { authorizedWebhook, parseWebhook } from "./webhook";

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => {
      chunks.push(chunk);
      if (chunks.reduce((sum, part) => sum + part.length, 0) > 1_000_000) {
        reject(new Error("Webhook body is too large."));
        req.destroy();
      }
    });
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

async function deliver(store: Store, guid: string, chatGuid: string, reply: string) {
  await store.markMessage(guid, "sending");
  await sendMessage({ chatGuid, text: reply, tempGuid: `nomi-${guid}` });
  await store.markMessage(guid, "sent");
}

export async function acceptWebhook(store: Store, payload: unknown) {
  const incoming = parseWebhook(payload);
  if (!incoming) return;
  const claim = await store.claimMessage(incoming.guid, { senderId: incoming.senderId, chatGuid: incoming.chatGuid });
  if (claim.action === "skip") return;
  if (claim.action === "resend") {
    await deliver(store, incoming.guid, incoming.chatGuid, claim.reply);
    return;
  }

  const user = await store.getOrCreate(incoming.senderId);
  user.chatGuid = incoming.chatGuid;
  await store.save(user);
  recordConsent(incoming.senderId);

  const attachment = incoming.attachments.find((item) => item.mimeType.startsWith("image/") || item.mimeType.startsWith("audio/")) ?? null;
  let media = null;
  if (attachment) {
    const file = await getAttachment(attachment.guid);
    const mimeType = attachment.mimeType.startsWith("image/") || attachment.mimeType.startsWith("audio/") ? attachment.mimeType : file.mimeType;
    media = {
      kind: mimeType.startsWith("audio/") ? ("audio" as const) : mimeType.startsWith("image/") ? ("image" as const) : ("file" as const),
      mimeType,
      name: attachment.name,
      bytes: file.bytes,
    };
  }

  if (isCancelRequest(incoming.text)) {
    const cancelled = await store.cancelProcessing(incoming.senderId);
    if (cancelled) {
      await deliver(store, incoming.guid, incoming.chatGuid, templates.recipeCancelled);
      return;
    }
  }

  const requestId = randomUUID();
  const recipeRequest = isRecipeRequest(incoming.text);
  const lock = await store.acquireProcessing(incoming.senderId, { guid: incoming.guid, text: incoming.text, type: recipeRequest ? "recipe" : "message", requestId });
  if (!lock.ok) {
    if (lock.notify) await sendMessage({ chatGuid: incoming.chatGuid, text: templates.recipeBusy, tempGuid: `nomi-busy-${incoming.guid}` });
    await store.markMessage(incoming.guid, "sent");
    return;
  }

  let finished = false;
  const started = Date.now();
  const ack = setTimeout(() => {
    if (finished || !recipeRequest) return;
    void store.markProcessingAck(incoming.senderId, requestId).then((first) => {
      if (!first || finished) return;
      return sendMessage({ chatGuid: incoming.chatGuid, text: templates.recipeProcessing, tempGuid: `nomi-ack-${incoming.guid}` });
    }).catch((error) => console.error("[nomi] processing note", error instanceof Error ? error.message : error));
  }, 2_500);
  await startTyping(incoming.chatGuid);
  try {
    const reply = await handleMessage(store, incoming.senderId, { text: incoming.text, media });
    finished = true;
    clearTimeout(ack);
    if (!(await store.ownsProcessing(incoming.senderId, requestId))) {
      await store.markMessage(incoming.guid, "sent");
      return;
    }
    if (!reply) {
      await store.markMessage(incoming.guid, "sent");
      return;
    }
    await store.saveReply(incoming.guid, reply);
    const sendStarted = Date.now();
    await deliver(store, incoming.guid, incoming.chatGuid, reply);
    console.log(JSON.stringify({ event: "reply", recipe: recipeRequest, totalMs: Date.now() - started, sendMs: Date.now() - sendStarted, geminiCalls: recipeRequest && reply.includes("View Recipe:") ? 0 : undefined }));
  } catch (error) {
    finished = true;
    clearTimeout(ack);
    await store.markMessage(incoming.guid, "failed");
    console.error("[nomi] bluebubbles reply failed", error instanceof Error ? error.message : error);
  } finally {
    finished = true;
    clearTimeout(ack);
    await store.releaseProcessing(incoming.senderId, requestId);
    await stopTyping(incoming.chatGuid).catch(() => undefined);
  }
}

export function startWebhook(store: Store) {
  const port = Number(process.env.PORT || process.env.NOMI_PORT || 8787);
  const server = createServer((req, res) => {
    void handleRequest(store, req, res);
  });
  server.on("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "EADDRINUSE") {
      console.error(`[nomi] Port ${port} is already in use. Nomi is already running, so this copy stopped.`);
      process.exit(0);
    }
    console.error("[nomi] webhook", error.message);
    process.exit(1);
  });
  server.listen(port, "0.0.0.0", () => {
    console.log(`[nomi] webhook listening on ${port}/webhooks/bluebubbles`);
  });
  return server;
}

async function handleRequest(store: Store, req: IncomingMessage, res: ServerResponse) {
  const host = req.headers.host || "localhost";
  const url = new URL(req.url || "/", `http://${host}`);
  if (req.method === "GET" && url.pathname === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true, provider: "bluebubbles" }));
    return;
  }
  if (req.method !== "POST" || url.pathname !== "/webhooks/bluebubbles") {
    res.writeHead(404);
    res.end();
    return;
  }
  const headerEntries: [string, string][] = [];
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === "string") headerEntries.push([key, value]);
    else if (Array.isArray(value)) headerEntries.push([key, value.join(",")]);
  }
  if (!authorizedWebhook(url, new Headers(headerEntries))) {
    res.writeHead(401);
    res.end();
    return;
  }
  let payload: unknown;
  try {
    payload = JSON.parse(await readBody(req)) as unknown;
  } catch {
    res.writeHead(400);
    res.end();
    return;
  }
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ ok: true }));
  void acceptWebhook(store, payload).catch((error) => {
    console.error("[nomi] webhook", error instanceof Error ? error.message : error);
  });
}

export async function listenBlueBubbles(store: Store) {
  try {
    const ping = await testConnection();
    console.log(`[nomi] BlueBubbles connected at ${ping.url}`);
  } catch (error) {
    console.error(`[nomi] ${error instanceof Error ? error.message : "BlueBubbles is not reachable."}`);
  }
  startScheduler(store, {
    send: async (senderId, text) => {
      const user = await store.getOrCreate(senderId);
      const chatGuid = user.chatGuid || `iMessage;-;${user.senderId}`;
      await sendMessage({ chatGuid, text });
    },
  });
  startWebhook(store);
  console.log("Nomi is online.");
}
