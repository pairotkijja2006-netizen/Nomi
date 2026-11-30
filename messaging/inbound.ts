const REPLYABLE = new Set(["text", "attachment", "voice"]);

export const GREETING = "Hi! I'm Nomi, your little kitchen companion! 🍳";

type InboundContent = {
  type: string;
  text?: unknown;
  name?: unknown;
  mimeType?: unknown;
  read?: () => Promise<Uint8Array>;
};

export type InboundMedia = {
  kind: "image" | "audio" | "file";
  mimeType: string;
  name: string;
  bytes: Uint8Array;
};

export type Inbound = {
  text: string;
  media: InboundMedia | null;
};

type InboundMessage = {
  direction?: "inbound" | "outbound";
  sender?: { id: string };
  content: { type: string };
};

function kindFor(type: string, mimeType: string): InboundMedia["kind"] {
  if (type === "voice" || mimeType.startsWith("audio/")) return "audio";
  if (mimeType.startsWith("image/")) return "image";
  return "file";
}

/** Reads text, and attachment or voice bytes when Photon provides them. */
export async function readInbound(content: { type: string }): Promise<Inbound> {
  const raw = content as InboundContent;
  if (raw.type === "text" && typeof raw.text === "string") {
    return { text: raw.text, media: null };
  }
  if (raw.type === "attachment" || raw.type === "voice") {
    const bytes = typeof raw.read === "function" ? await raw.read() : new Uint8Array();
    const mimeType =
      typeof raw.mimeType === "string" && raw.mimeType
        ? raw.mimeType
        : raw.type === "voice"
          ? "audio/mp4"
          : "application/octet-stream";
    const name = typeof raw.name === "string" ? raw.name : raw.type;
    return {
      text: "",
      media: { kind: kindFor(raw.type, mimeType), mimeType, name, bytes },
    };
  }
  return { text: "", media: null };
}

export function shouldReply(message: InboundMessage): boolean {
  if (message.direction === "outbound") return false;
  if (!message.sender?.id) return false;
  return REPLYABLE.has(message.content.type);
}
