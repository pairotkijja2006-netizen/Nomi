import fs from "node:fs";
import path from "node:path";
import { blankUser, canonicalId, ensureUser, type UserDoc } from "./domain";
import { idleProcessing, lockDecision, processingActive, type ProcessingState } from "./processing";

export type MessageClaim = {
  guid: string;
  status: "received" | "processing" | "response_generated" | "sending" | "sent" | "failed";
  reply: string | null;
  chatGuid: string;
  senderId: string;
  updatedAt: string;
};

export type ClaimResult = { action: "process" } | { action: "skip" } | { action: "resend"; reply: string };

export type Store = {
  kind: "file" | "firestore";
  getOrCreate(senderId: string): Promise<UserDoc>;
  save(user: UserDoc): Promise<void>;
  deleteUser(senderId: string): Promise<void>;
  listUsers(): Promise<UserDoc[]>;
  claimMessage(guid: string, info: { senderId: string; chatGuid: string }): Promise<ClaimResult>;
  saveReply(guid: string, reply: string): Promise<void>;
  markMessage(guid: string, status: MessageClaim["status"]): Promise<void>;
  acquireProcessing(senderId: string, request: { guid: string; text: string; type: string; requestId: string }): Promise<{ ok: true } | { ok: false; notify: boolean }>;
  markProcessingAck(senderId: string, requestId: string): Promise<boolean>;
  ownsProcessing(senderId: string, requestId: string): Promise<boolean>;
  cancelProcessing(senderId: string): Promise<boolean>;
  releaseProcessing(senderId: string, requestId: string): Promise<void>;
};

type FileShape = { users: Record<string, UserDoc>; claims?: Record<string, MessageClaim> };

const STALE_MS = 120_000;

function decideClaim(existing: MessageClaim | undefined, info: { senderId: string; chatGuid: string }, guid: string): { result: ClaimResult; next?: MessageClaim } {
  const now = new Date().toISOString();
  if (!existing) {
    return {
      result: { action: "process" },
      next: { guid, status: "processing", reply: null, chatGuid: info.chatGuid, senderId: info.senderId, updatedAt: now },
    };
  }
  if (existing.status === "sent") return { result: { action: "skip" } };
  if (existing.reply && (existing.status === "response_generated" || existing.status === "sending" || existing.status === "failed")) {
    return { result: { action: "resend", reply: existing.reply }, next: { ...existing, status: "sending", updatedAt: now } };
  }
  const age = Date.now() - Date.parse(existing.updatedAt);
  if (existing.status === "processing" && age < STALE_MS) return { result: { action: "skip" } };
  return {
    result: { action: "process" },
    next: { ...existing, status: "processing", chatGuid: info.chatGuid, senderId: info.senderId, updatedAt: now },
  };
}

function dataDir(): string {
  return process.env.NOMI_DATA_DIR || path.join(process.cwd(), "data");
}

function filePath(): string {
  return path.join(dataDir(), "nomi-store.json");
}

function readFileStore(): FileShape {
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath(), "utf8")) as FileShape;
    if (!parsed || typeof parsed !== "object" || !parsed.users) return { users: {}, claims: {} };
    parsed.claims ??= {};
    return parsed;
  } catch {
    return { users: {} };
  }
}

function writeFileStore(data: FileShape) {
  fs.mkdirSync(dataDir(), { recursive: true });
  const tmp = `${filePath()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, filePath());
}

export function openFileStore(): Store {
  let chain: Promise<unknown> = Promise.resolve();
  const run = <T>(fn: () => T): Promise<T> => {
    const next = chain.then(fn, fn);
    chain = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  };

  return {
    kind: "file",
    getOrCreate(senderId) {
      return run(() => {
        const data = readFileStore();
        const id = canonicalId(senderId);
        const existing = data.users[id] ?? Object.values(data.users).find((user) => user.senderId === senderId);
        if (existing) {
          ensureUser(existing);
          if (existing.id !== id) {
            delete data.users[existing.id];
            existing.id = id;
            data.users[id] = existing;
            writeFileStore(data);
          }
          return existing;
        }
        const created = blankUser(senderId);
        data.users[created.id] = created;
        writeFileStore(data);
        return created;
      });
    },
    save(user) {
      return run(() => {
        const data = readFileStore();
        user.updatedAt = new Date().toISOString();
        data.users[user.id] = user;
        writeFileStore(data);
      });
    },
    deleteUser(senderId) {
      return run(() => {
        const data = readFileStore();
        for (const [id, user] of Object.entries(data.users)) {
          if (user.senderId === senderId) delete data.users[id];
        }
        writeFileStore(data);
      });
    },
    listUsers() {
      return run(() => Object.values(readFileStore().users).map((user) => ensureUser(user)));
    },
    claimMessage(guid, info) {
      return run(() => {
        const data = readFileStore();
        const decision = decideClaim(data.claims?.[guid], info, guid);
        if (decision.next) {
          data.claims ??= {};
          data.claims[guid] = decision.next;
          writeFileStore(data);
        }
        return decision.result;
      });
    },
    saveReply(guid, reply) {
      return run(() => {
        const data = readFileStore();
        const claim = data.claims?.[guid];
        if (!claim) return;
        claim.reply = reply;
        claim.status = "response_generated";
        claim.updatedAt = new Date().toISOString();
        writeFileStore(data);
      });
    },
    markMessage(guid, status) {
      return run(() => {
        const data = readFileStore();
        const claim = data.claims?.[guid];
        if (!claim) return;
        claim.status = status;
        claim.updatedAt = new Date().toISOString();
        writeFileStore(data);
      });
    },
    acquireProcessing(senderId, request) {
      return run(() => {
        const data = readFileStore();
        const user = fileUser(data, senderId);
        if (!user) return { ok: false as const, notify: false };
        const decision = lockDecision(user.processing, Date.now(), request);
        user.processing = decision.state;
        data.users[user.id] = user;
        writeFileStore(data);
        return decision.action === "acquire" ? { ok: true as const } : { ok: false as const, notify: decision.notify };
      });
    },
    markProcessingAck(senderId, requestId) {
      return run(() => {
        const data = readFileStore();
        const user = fileUser(data, senderId);
        if (!user?.processing || user.processing.requestId !== requestId || user.processing.ackSent) return false;
        user.processing.ackSent = true;
        writeFileStore(data);
        return true;
      });
    },
    ownsProcessing(senderId, requestId) {
      return run(() => {
        const user = fileUser(readFileStore(), senderId);
        return Boolean(user?.processing && user.processing.requestId === requestId && !user.processing.cancelled && processingActive(user.processing, Date.now()));
      });
    },
    cancelProcessing(senderId) {
      return run(() => {
        const data = readFileStore();
        const user = fileUser(data, senderId);
        if (!user?.processing || !processingActive(user.processing, Date.now())) return false;
        user.processing.cancelled = true;
        user.processing.status = "cancelled";
        writeFileStore(data);
        return true;
      });
    },
    releaseProcessing(senderId, requestId) {
      return run(() => {
        const data = readFileStore();
        const user = fileUser(data, senderId);
        if (!user?.processing || user.processing.requestId !== requestId) return;
        user.processing = { ...idleProcessing(), status: user.processing.cancelled ? "cancelled" : "completed", updatedAt: new Date().toISOString() };
        writeFileStore(data);
      });
    },
  };
}

function fileUser(data: FileShape, senderId: string): UserDoc | null {
  const id = canonicalId(senderId);
  return data.users[id] ?? Object.values(data.users).find((user) => user.senderId === senderId) ?? null;
}

async function openFirestore(): Promise<Store | null> {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  const file = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  if (!raw && !file) return null;
  const { cert, getApps, initializeApp } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  if (!getApps().length) {
    const credential = raw
      ? cert(JSON.parse(raw) as Parameters<typeof cert>[0])
      : cert(file as string);
    initializeApp({ credential });
  }
  const db = getFirestore();
  const col = db.collection("users");
  const legacy = db.collection("nomiUsers");
  const claims = db.collection("processedMessages");

  return {
    kind: "firestore",
    async getOrCreate(senderId) {
      const id = canonicalId(senderId);
      const direct = await col.doc(id).get();
      if (direct.exists) return ensureUser(direct.data() as UserDoc);
      const found = await col.where("senderId", "==", senderId).limit(1).get();
      const old = found.empty ? await legacy.where("senderId", "==", senderId).limit(1).get() : found;
      if (!old.empty) {
        const user = ensureUser(old.docs[0].data() as UserDoc);
        user.id = id;
        await col.doc(id).set(user);
        return user;
      }
      const created = blankUser(senderId);
      await col.doc(created.id).set(created);
      return created;
    },
    async save(user) {
      user.updatedAt = new Date().toISOString();
      await col.doc(user.id).set(user);
    },
    async deleteUser(senderId) {
      const id = canonicalId(senderId);
      await col.doc(id).delete();
    },
    async listUsers() {
      const snap = await col.get();
      return snap.docs.map((doc) => ensureUser(doc.data() as UserDoc));
    },
    async claimMessage(guid, info) {
      const ref = claims.doc(guid);
      return db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const decision = decideClaim(snap.exists ? (snap.data() as MessageClaim) : undefined, info, guid);
        if (decision.next) tx.set(ref, decision.next);
        return decision.result;
      });
    },
    async saveReply(guid, reply) {
      await claims.doc(guid).set({ reply, status: "response_generated", updatedAt: new Date().toISOString() }, { merge: true });
    },
    async markMessage(guid, status) {
      await claims.doc(guid).set({ status, updatedAt: new Date().toISOString() }, { merge: true });
    },
    async acquireProcessing(senderId, request) {
      const ref = col.doc(canonicalId(senderId));
      return db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists) return { ok: false as const, notify: false };
        const user = ensureUser(snap.data() as UserDoc);
        const decision = lockDecision(user.processing, Date.now(), request);
        tx.set(ref, { processing: decision.state }, { merge: true });
        return decision.action === "acquire" ? { ok: true as const } : { ok: false as const, notify: decision.notify };
      });
    },
    async markProcessingAck(senderId, requestId) {
      const ref = col.doc(canonicalId(senderId));
      return db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const processing = (snap.data()?.processing ?? null) as ProcessingState | null;
        if (!processing || processing.requestId !== requestId || processing.ackSent) return false;
        tx.set(ref, { processing: { ...processing, ackSent: true } }, { merge: true });
        return true;
      });
    },
    async ownsProcessing(senderId, requestId) {
      const snap = await col.doc(canonicalId(senderId)).get();
      const processing = (snap.data()?.processing ?? null) as ProcessingState | null;
      return Boolean(processing && processing.requestId === requestId && !processing.cancelled && processingActive(processing, Date.now()));
    },
    async cancelProcessing(senderId) {
      const ref = col.doc(canonicalId(senderId));
      return db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const processing = (snap.data()?.processing ?? null) as ProcessingState | null;
        if (!processing || !processingActive(processing, Date.now())) return false;
        tx.set(ref, { processing: { ...processing, cancelled: true, status: "cancelled" } }, { merge: true });
        return true;
      });
    },
    async releaseProcessing(senderId, requestId) {
      const ref = col.doc(canonicalId(senderId));
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const processing = (snap.data()?.processing ?? null) as ProcessingState | null;
        if (!processing || processing.requestId !== requestId) return;
        tx.set(ref, { processing: { ...idleProcessing(), status: processing.cancelled ? "cancelled" : "completed", updatedAt: new Date().toISOString() } }, { merge: true });
      });
    },
  };
}

export async function openStore(): Promise<Store> {
  try {
    const remote = await openFirestore();
    if (remote) {
      console.log("[nomi] memory store: firestore");
      return remote;
    }
  } catch (error) {
    console.error("[nomi] firestore unavailable, using the local file store", error);
  }
  console.log("[nomi] memory store: local file. Set FIREBASE_SERVICE_ACCOUNT to use Firestore.");
  return openFileStore();
}
