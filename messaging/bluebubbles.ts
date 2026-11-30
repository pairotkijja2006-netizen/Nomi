import { randomUUID } from "node:crypto";

export class BlueBubblesError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = "BlueBubblesError";
    this.status = status;
  }
}

export type Outbound = { chatGuid: string; text: string; tempGuid?: string };

function deployed(): boolean {
  return Boolean(process.env.RAILWAY_ENVIRONMENT || process.env.NOMI_REMOTE === "1");
}

/** Local URL on this Mac. The public Cloudflare URL when Nomi itself is hosted elsewhere. */
export function bluebubblesBaseUrl(): string {
  const local = process.env.BLUEBUBBLES_LOCAL_URL || "http://localhost:1234";
  const remote = process.env.BLUEBUBBLES_URL || "";
  if (deployed()) return remote || local;
  return local || remote;
}

function password(): string {
  const value = process.env.BLUEBUBBLES_PASSWORD;
  if (!value) throw new BlueBubblesError("Set BLUEBUBBLES_PASSWORD in the environment.");
  return value;
}

function timeoutMs(): number {
  const value = Number(process.env.BLUEBUBBLES_TIMEOUT_MS || 15_000);
  return Number.isFinite(value) && value >= 1_000 ? value : 15_000;
}

function safeUrl(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.search = "";
    return parsed.toString();
  } catch {
    return bluebubblesBaseUrl();
  }
}

async function request(path: string, init: RequestInit = {}, attempt = 0): Promise<Response> {
  const url = new URL(path, bluebubblesBaseUrl());
  url.searchParams.set("password", password());
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs());
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    if ((response.status === 502 || response.status === 503 || response.status === 504) && attempt < 2) {
      await new Promise((resolve) => setTimeout(resolve, 500 * 2 ** attempt));
      return request(path, init, attempt + 1);
    }
    return response;
  } catch (error) {
    if (attempt < 2) {
      await new Promise((resolve) => setTimeout(resolve, 500 * 2 ** attempt));
      return request(path, init, attempt + 1);
    }
    const reason = error instanceof Error && error.name === "AbortError" ? "timed out" : "is unreachable";
    throw new BlueBubblesError(`BlueBubbles ${reason} at ${safeUrl(url.toString())}. The Mac running Messages has to stay awake.`);
  } finally {
    clearTimeout(timer);
  }
}

async function jsonBody(response: Response): Promise<{ status?: number; message?: string; data?: Record<string, unknown>; error?: { error?: string } }> {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as { status?: number; message?: string; data?: Record<string, unknown>; error?: { error?: string } };
  } catch {
    throw new BlueBubblesError(`BlueBubbles returned a non-JSON response (${response.status}).`);
  }
}

function fail(response: Response, body: { message?: string; error?: { error?: string } }, action: string): never {
  const detail = body.error?.error || body.message || response.statusText;
  throw new BlueBubblesError(`${action} failed (${response.status}): ${detail}`, response.status);
}

let typingSupported: boolean | null = null;

export async function testConnection(): Promise<{ ok: true; url: string }> {
  const response = await request("/api/v1/ping");
  const body = await jsonBody(response);
  if (!response.ok) fail(response, body, "Ping");
  return { ok: true, url: safeUrl(bluebubblesBaseUrl()) };
}

export async function sendMessage(input: Outbound): Promise<{ guid: string | null }> {
  const tempGuid = input.tempGuid || randomUUID();
  const response = await request("/api/v1/message/text", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      chatGuid: input.chatGuid,
      tempGuid,
      message: input.text,
      method: "apple-script",
    }),
  });
  const body = await jsonBody(response);
  if (!response.ok) fail(response, body, "Send");
  const guid = typeof body.data?.guid === "string" ? body.data.guid : null;
  return { guid };
}

export async function sendAttachment(input: { chatGuid: string; name: string; mimeType: string; bytes: Uint8Array }): Promise<void> {
  const form = new FormData();
  form.set("chatGuid", input.chatGuid);
  form.set("tempGuid", randomUUID());
  form.set("name", input.name);
  form.set("method", "apple-script");
  form.set("attachment", new Blob([Buffer.from(input.bytes)], { type: input.mimeType }), input.name);
  const response = await request("/api/v1/message/attachment", { method: "POST", body: form });
  const body = await jsonBody(response);
  if (!response.ok) fail(response, body, "Attachment send");
}

export async function getAttachment(guid: string): Promise<{ bytes: Uint8Array; mimeType: string; name: string }> {
  const response = await request(`/api/v1/attachment/${encodeURIComponent(guid)}/download`);
  if (!response.ok) {
    const body = await jsonBody(response).catch(() => ({}));
    fail(response, body, "Attachment download");
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  const mimeType = response.headers.get("content-type") || "application/octet-stream";
  return { bytes, mimeType, name: guid };
}

export async function getChat(chatGuid: string): Promise<unknown> {
  const response = await request(`/api/v1/chat/${encodeURIComponent(chatGuid)}`);
  const body = await jsonBody(response);
  if (!response.ok) fail(response, body, "Chat lookup");
  return body.data ?? null;
}

export async function getMessages(chatGuid: string, limit = 20): Promise<unknown> {
  const response = await request(`/api/v1/chat/${encodeURIComponent(chatGuid)}/message?limit=${limit}`);
  const body = await jsonBody(response);
  if (!response.ok) fail(response, body, "Message lookup");
  return body.data ?? [];
}

async function typing(chatGuid: string, display: boolean): Promise<void> {
  if (typingSupported === false) return;
  const response = await request(`/api/v1/chat/${encodeURIComponent(chatGuid)}/typing`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ display }),
  });
  if (response.status === 400 || response.status === 403 || response.status === 404) {
    typingSupported = false;
    return;
  }
  if (!response.ok) {
    typingSupported = false;
    return;
  }
  typingSupported = true;
}

export function startTyping(chatGuid: string): Promise<void> {
  return typing(chatGuid, true);
}

export function stopTyping(chatGuid: string): Promise<void> {
  return typing(chatGuid, false);
}

export function getSenderIdentity(data: {
  handle?: { address?: string };
  chats?: { guid?: string; chatIdentifier?: string }[];
}): { id: string; chatGuid: string } | null {
  const address = data.handle?.address?.trim();
  const chatGuid = data.chats?.find((chat) => chat.guid)?.guid?.trim();
  if (!address && !chatGuid) return null;
  const id = address || data.chats?.[0]?.chatIdentifier?.trim() || "";
  if (!id) return null;
  return { id, chatGuid: chatGuid || `iMessage;-;${id}` };
}
