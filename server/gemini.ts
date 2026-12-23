import { z } from "zod";
import { MODEL } from "../src/engine/cost.ts";
import { ANSWERS, DISTRESS, SIGNALS, type Reading, type Session, type Tokens } from "../src/engine/session.ts";
import type { Spoken } from "../src/engine/turn.ts";
import { READ_PROMPT, READ_SCHEMA, REPLY_SCHEMA, replyPrompt } from "./prompts.ts";

const TIMEOUT_MS = 9_000;
const answer = z.object({
  candidates: z.array(z.object({ content: z.object({ parts: z.array(z.object({ text: z.string().optional() })) }) })).min(1),
  usageMetadata: z.object({ promptTokenCount: z.number().default(0), candidatesTokenCount: z.number().default(0), thoughtsTokenCount: z.number().default(0) }),
});
const readingSchema = z.object({ signals: z.array(z.enum(SIGNALS)), distress: z.enum(DISTRESS), studentName: z.string().trim().min(1).max(40).nullable() });

const replySchema = z.object({ line: z.string(), answer: z.enum(ANSWERS) });

export interface Answered<T> { value: T; tokens: Tokens }

async function call(key: string, body: object): Promise<Answered<string>> {
  const ask = (): Promise<Response> => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": key },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    body: JSON.stringify(body),
  });
  let res = await ask();
  // "Busy" usually passes within a second. A used-up limit does not, so that is not retried.
  if (res.status === 503) {
    await new Promise((r) => setTimeout(r, 600));
    res = await ask();
  }
  if (!res.ok) throw new Error(`model answered ${res.status}`);
  const { candidates, usageMetadata: u } = answer.parse(await res.json());
  const value = (candidates[0]?.content.parts ?? []).map((p) => p.text ?? "").join("").trim();
  if (!value) throw new Error("model answered nothing");
  return { value, tokens: { input: u.promptTokenCount, output: u.candidatesTokenCount + u.thoughtsTokenCount } };
}

const script = (s: Session): string => s.turns.filter((t) => !t.distressed).slice(-12).map((t) => `${t.who === "student" ? "STUDENT" : "MARGARET"}: ${t.text}`).join("\n");

export async function readLine(key: string, s: Session, text: string): Promise<Answered<Reading>> {
  const { value, tokens } = await call(key, {
    systemInstruction: { parts: [{ text: READ_PROMPT }] },
    contents: [{ role: "user", parts: [{ text: `Earlier:\n${script(s) || "(nothing yet)"}\n\nLATEST student line: ${JSON.stringify(text)}` }] }],
    generationConfig: { temperature: 0, maxOutputTokens: 300, responseMimeType: "application/json", responseJsonSchema: READ_SCHEMA },
  });
  return { value: readingSchema.parse(JSON.parse(value)), tokens };
}

/** What a speech engine would read out wrongly. */
export const speakable = (text: string): string => text.replace(/\*[^*]*\*|\([^)]*\)|\[[^\]]*\]/g, " ").replace(/^\s*margaret:\s*/i, "").replace(/["“”*_#]/g, "").replace(/\s+/g, " ").trim();

export async function speakAsMargaret(key: string, s: Session): Promise<Answered<Spoken>> {
  const { value, tokens } = await call(key, {
    systemInstruction: { parts: [{ text: replyPrompt(s) }] },
    contents: s.turns.filter((t) => !t.distressed).slice(-40).map((t) => ({ role: t.who === "student" ? "user" : "model", parts: [{ text: t.text }] })),
    generationConfig: { temperature: 0.8, maxOutputTokens: 250, responseMimeType: "application/json", responseJsonSchema: REPLY_SCHEMA },
  });
  const { line, answer: said } = replySchema.parse(JSON.parse(value));
  const text = speakable(line).slice(0, 800);
  if (!text) throw new Error("nothing left to say");
  return { value: { text, answer: said }, tokens };
}
