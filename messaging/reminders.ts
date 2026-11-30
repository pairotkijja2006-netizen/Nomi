import { hasConsent } from "./consent";

type CloudLine = {
  user(senderId: string): Promise<{ id: string }>;
  space: {
    create(user: { id: string }): Promise<{ send(text: string): Promise<unknown> }>;
  };
};

/**
 * Texts someone who has already messaged Nomi. Refuses unknown numbers so
 * Nomi cannot start a conversation with a person who has not opted in.
 * Pass the narrowed cloud platform: `imessage(app)`.
 */
export async function sendReminder(platform: object, senderId: string, text: string) {
  if (!hasConsent(senderId)) {
    throw new Error(`No consent on file for ${senderId}. They need to text Nomi first.`);
  }
  const line = platform as CloudLine;
  const user = await line.user(senderId);
  const space = await line.space.create(user);
  await space.send(text);
}
