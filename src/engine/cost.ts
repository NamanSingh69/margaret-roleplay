import type { Tokens } from "./session.ts";

export const MODEL = "gemini-3.5-flash-lite";
/** Paid list price in US dollars per million tokens, from ai.google.dev/gemini-api/docs/pricing, checked 22 Dec 2026. */
const PRICE = { input: 0.3, output: 2.5 };

export const sessionCostUsd = (t: Tokens): number => (t.input * PRICE.input + t.output * PRICE.output) / 1_000_000;
