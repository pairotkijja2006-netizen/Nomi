import { timingSafeEqual } from "node:crypto";

export type IncomingAttachment = { guid: string; mimeType: string; name: string };

export type IncomingMessage = {
  guid: string;
  text: string;
  senderId: string;
  chatGuid: string;
  attachments: IncomingAttachment[];
};

function same(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** Accepts the server password or a separate webhook secret. Fails closed when neither is configured. */
export function authorizedWebhook(url: URL, headers: Headers): boolean {
  const expected = [process.env.BLUEBUBBLES_WEBHOOK_SECRET, process.env.BLUEBUBBLES_PASSWORD].filter(
    (value): value is string => Boolean(value),
  );
  if (expected.length === 0) return false;
  const presented = [
    url.searchParams.get("password"),
    url.searchParams.get("guid"),
    url.searchParams.get("token"),
    headers.get("x-bluebubbles-password"),
    headers.get("x-nomi-webhook-secret"),
  ].filter((value): value is string => Boolean(value));
  return presented.some((value) => expected.some((secret) => same(value, secret)));
}

type Raw = {
  type?: string;
  data?: {
    guid?: string;
    text?: string | null;
    isFromMe?: boolean;
    associatedMessageGuid?: string | null;
    handle?: { address?: string };
    chats?: { guid?: string; chatIdentifier?: string }[];
    attachments?: { guid?: string; mimeType?: string; transferName?: string; uti?: string }[];
  };
};

/** Normalizes a BlueBubbles new-message event. Own messages and other events return null. */
export function parseWebhook(payload: unknown): IncomingMessage | null {
  if (!payload || typeof payload !== "object") return null;
  const event = payload as Raw;
  if (event.type !== "new-message" || !event.data) return null;
  if (event.data.isFromMe) return null;
  if (event.data.associatedMessageGuid) return null;
  const guid = event.data.guid?.trim();
  if (!guid) return null;
  const address = event.data.handle?.address?.trim();
  const chatGuid = event.data.chats?.find((chat) => chat.guid)?.guid?.trim();
  const senderId = address || event.data.chats?.[0]?.chatIdentifier?.trim() || "";
  if (!senderId) return null;
  const attachments = (event.data.attachments ?? [])
    .filter((item) => item.guid)
    .map((item) => ({
      guid: item.guid as string,
      mimeType: item.mimeType || "application/octet-stream",
      name: item.transferName || item.guid || "file",
    }));
  return {
    guid,
    text: typeof event.data.text === "string" ? event.data.text : "",
    senderId,
    chatGuid: chatGuid || `iMessage;-;${senderId}`,
    attachments,
  };
}
