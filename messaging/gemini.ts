import {
  FunctionCallingConfigMode,
  GoogleGenAI,
  Type,
  type Content,
  type FunctionDeclaration,
  type GenerateContentResponse,
  type Schema,
} from "@google/genai";
import { allowGeminiCall, recordGemini } from "./usage";

const RETRY_MS = [1_000, 3_000, 8_000];

export class ModelError extends Error {
  retryable: boolean;
  constructor(message: string, retryable: boolean) {
    super(message);
    this.name = "ModelError";
    this.retryable = retryable;
  }
}

export function liteModel(): string {
  return process.env.GEMINI_LITE_MODEL || "gemini-3.5-flash-lite";
}

export function geminiModel(): string {
  return process.env.GEMINI_MODEL || "gemini-3.5-flash";
}

function client(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new ModelError("GEMINI_API_KEY is not set.", false);
  return new GoogleGenAI({ apiKey, httpOptions: { timeout: 25_000 } });
}

function retryable(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /429|500|503|504|UNAVAILABLE|DEADLINE|RESOURCE_EXHAUSTED|high demand|rate/i.test(message);
}

function tokens(response: GenerateContentResponse): { input: number; output: number } {
  const usage = response.usageMetadata as { promptTokenCount?: number; candidatesTokenCount?: number } | undefined;
  return { input: usage?.promptTokenCount ?? 0, output: usage?.candidatesTokenCount ?? 0 };
}

async function generate(params: Parameters<GoogleGenAI["models"]["generateContent"]>[0]): Promise<GenerateContentResponse> {
  if (!allowGeminiCall()) throw new ModelError("Daily Gemini limit reached.", false);
  const ai = client();
  const primary = String(params.model || geminiModel());
  const models = [...new Set([primary, liteModel()])];
  let last: unknown;
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent({ ...params, model });
        const counted = tokens(response);
        recordGemini(model, counted.input, counted.output);
        return response;
      } catch (error) {
        last = error;
        recordGemini(model, 0, 0, true);
        if (!retryable(error)) {
          const message = error instanceof Error ? error.message : "Gemini request failed.";
          throw new ModelError(message, false);
        }
        if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, RETRY_MS[0]));
      }
    }
  }
  const message = last instanceof Error ? last.message : "Gemini request failed.";
  throw new ModelError(message, true);
}

export type MediaPart = { mimeType: string; bytes: Uint8Array };

export function inlineMedia(media: MediaPart) {
  return {
    inlineData: {
      mimeType: media.mimeType,
      data: Buffer.from(media.bytes).toString("base64"),
    },
  };
}

export async function generateText(system: string, prompt: string, media?: MediaPart, model = geminiModel()): Promise<string> {
  const response = await generate({
    model,
    contents: [{ role: "user", parts: [...(media ? [inlineMedia(media)] : []), { text: prompt }] }],
    config: { systemInstruction: system },
  });
  return response.text?.trim() ?? "";
}

export async function generateJson(
  system: string,
  prompt: string,
  schema: Schema,
  media?: MediaPart,
  model = liteModel(),
): Promise<unknown> {
  const response = await generate({
    model,
    contents: [{ role: "user", parts: [...(media ? [inlineMedia(media)] : []), { text: prompt }] }],
    config: {
      systemInstruction: system,
      responseMimeType: "application/json",
      responseSchema: schema,
    },
  });
  const text = response.text?.trim();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

const MAX_ROUNDS = Number(process.env.NOMI_MAX_TOOL_ROUNDS || 4);

/** Runs Gemini with tools. The execute callback is the only thing allowed to touch storage. */
export async function runWithTools(options: {
  system: string;
  contents: Content[];
  tools: FunctionDeclaration[];
  execute: (name: string, args: unknown) => Promise<Record<string, unknown>>;
}): Promise<{ text: string; toolsUsed: { name: string; ok: boolean }[] }> {
  const contents = [...options.contents];
  const toolsUsed: { name: string; ok: boolean }[] = [];
  let response = await generate({
    model: geminiModel(),
    contents,
    config: {
      systemInstruction: options.system,
      tools: [{ functionDeclarations: options.tools }],
      toolConfig: { functionCallingConfig: { mode: FunctionCallingConfigMode.AUTO } },
    },
  });

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const calls = response.functionCalls ?? [];
    if (calls.length === 0) break;
    const modelContent = response.candidates?.[0]?.content;
    if (modelContent) contents.push(modelContent);
    const parts = [];
    for (const call of calls) {
      const name = call.name || "unknown";
      let result: Record<string, unknown>;
      try {
        result = await options.execute(name, call.args ?? {});
      } catch (error) {
        result = { ok: false, error: error instanceof Error ? error.message : "Tool failed." };
      }
      toolsUsed.push({ name, ok: result.ok === true });
      parts.push({
        functionResponse: {
          name,
          id: call.id,
          response: JSON.parse(JSON.stringify(result)) as Record<string, unknown>,
        },
      });
    }
    contents.push({ role: "user", parts });
    response = await generate({
      model: geminiModel(),
      contents,
      config: {
        systemInstruction: options.system,
        tools: [{ functionDeclarations: options.tools }],
        toolConfig: { functionCallingConfig: { mode: FunctionCallingConfigMode.AUTO } },
      },
    });
  }

  return { text: response.text?.trim() ?? "", toolsUsed };
}

export const jsonObject = (properties: Schema["properties"], required?: string[]): Schema => ({
  type: Type.OBJECT,
  properties,
  required,
});
