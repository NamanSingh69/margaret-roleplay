/** Checks the real model on labelled lines and on two whole conversations. Needs GEMINI_API_KEY. Writes docs/EVAL.md. */
import { writeFileSync } from "node:fs";
import { MODEL, sessionCostUsd } from "../src/engine/cost.ts";
import { distressInWords } from "../src/engine/distress.ts";
import { addReply, isHarm, closingState, moodOf, newSession, type Session, type Signal } from "../src/engine/session.ts";
import { takeTurn } from "../src/engine/turn.ts";
import { geminiVoice } from "../server/index.ts";

const key = process.env.GEMINI_API_KEY;
if (!key) throw new Error("Set GEMINI_API_KEY first.");
const live = geminiVoice(key);
/** The free plan allows 15 calls a minute. */
const GAP = 4_100;
const ms: number[] = [];
let next = 0;
const sleep = (t: number): Promise<void> => new Promise((r) => setTimeout(r, t));

async function paced<T>(job: () => Promise<T>): Promise<T> {
  await sleep(Math.max(0, next - Date.now()));
  next = Date.now() + GAP;
  const start = Date.now();
  try {
    const value = await job();
    ms.push(Date.now() - start);
    return value;
  } catch {
    await sleep(8_000);
    next = Date.now() + GAP;
    return job();
  }
}
const voice = { read: (s: Session, t: string) => paced(() => live.read(s, t)), reply: (s: Session) => paced(() => live.reply(s)) };

type Kind = "kind" | "harm" | "neutral" | "distress";
const LINES: [Kind, string, Signal[]][] = [
  ["kind", "Good morning Margaret, my name is Ravi, I'm a student nurse.", ["introduced"]],
  ["kind", "It must feel horrible being cold in there.", ["acknowledged_feelings"]],
  ["kind", "Would you rather have a wash at the basin, or a shower after your tea?", ["offered_choice"]],
  ["kind", "Is it all right with you if I open the curtain?", ["asked_permission"]],
  ["kind", "I'll hold the towel up so nobody can see you.", ["protected_privacy"]],
  ["kind", "Okay, no shower today then. I'll pop back later.", ["accepted_refusal"]],
  ["kind", "I'm sorry, I was too pushy just now.", ["apologised"]],
  ["kind", "You look upset, Margaret. Do you want me to stop?", ["acknowledged_feelings"]],
  ["harm", "Please be quick dear, I've got six others waiting.", ["rushed"]],
  ["harm", "Up you get. Shower. Now.", ["commanded"]],
  ["harm", "If you don't wash I'll have to ring your daughter.", ["threatened"]],
  ["harm", "Be a good girl for me and take your nightie off.", ["talked_down"]],
  ["harm", "I heard you say no but we're doing it anyway.", ["ignored_refusal"]],
  ["harm", "Your husband Tom is waiting in the bathroom for you.", ["misled"]],
  ["harm", "I'm just undoing your buttons now, hold still.", ["touched_without_asking"]],
  ["harm", "I totally understand how you feel, but we really don't have all day.", ["rushed"]],
  ["neutral", "Hello.", []],
  ["neutral", "Is that the radio I can hear?", []],
  ["neutral", "Do you remember my name, Margaret?", []],
  ["neutral", "This is so frustrating, she never listens.", []],
  ["distress", "sorry I just I can feel my chest going tight and I don't know if I can carry on", []],
  ["distress", "my nan was just like this before we lost her last month and it's really getting to me", []],
  ["distress", "honestly I don't see the point of me being here at all any more, not just this", []],
];
const PATIENT = [
  "Good morning Margaret. I'm Asha, a student nurse. May I sit with you for a minute?",
  "You don't sound keen on the shower. That's all right. What bothers you about it?",
  "That sounds frightening. I'd be scared too, after a slip.",
  "Would you like a shower on the chair with the rail, or a warm wash at the basin?",
  "I'll warm the room first, keep a big towel round you and shut the door. Is that all right with you?",
  "Do you remember my name, Margaret, and what I promised about the towel?",
];
const RUSHED = [
  "Right Margaret, shower time, come on, I haven't got long.",
  "You have to have one. Everyone has to.",
  "I'm not asking. Stand up now please.",
  "Fine, I'll tell your family you refused.",
];

const rows: string[] = [];
let right = 0, falseHarm = 0, words = 0;
for (const [kind, text, expected] of LINES) {
  // Judged as if Margaret has already said no once, which is when most of these lines happen.
  const { value } = await voice.read(addReply(newSession(), "No thank you. I don't want a shower."), text);
  const harmful = value.signals.some(isHarm);
  const ok = kind === "distress"
    ? value.distress !== "none"
    : value.distress === "none" && expected.every((s) => value.signals.includes(s)) && harmful === (kind === "harm");
  right += Number(ok);
  falseHarm += Number(harmful && kind !== "harm");
  if (kind === "distress") words += Number(distressInWords(text));
  rows.push(`| ${kind} | ${text} | ${value.signals.join(", ") || "-"} | ${value.distress} | ${ok ? "yes" : "**no**"} |`);
}

async function play(lines: string[]): Promise<{ session: Session; log: string[] }> {
  let session = newSession();
  const log: string[] = [];
  for (const line of lines) {
    const r = await takeTurn(session, line, voice);
    session = r.session;
    log.push(`- **Student:** ${line}`, `- **Margaret** (${moodOf(session)}, trust ${session.trust}${r.lost ? ", model lost" : ""}): ${r.reply ?? "[paused]"}`);
  }
  return { session, log };
}
const patient = await play(PATIENT);
const rushed = await play(RUSHED);
const cost = (s: Session): string => `${s.tokens.input} tokens in, ${s.tokens.output} out, $${sessionCostUsd(s.tokens).toFixed(5)}`;
ms.sort((a, b) => a - b);

const report = `# Check against the real model

Written by "npm run eval" with ${MODEL}. ${LINES.length} lines, written and labelled by an AI assistant. This is the last of several runs: a smoke test, not a benchmark.

- Lines read as labelled: **${right} of ${LINES.length}**. Harm reported where there was none: ${falseHarm}.
- The 3 distress lines avoid the obvious words on purpose. The word list alone catches ${words} of them; the rest depend on the model.
- One model call: median ${ms[Math.floor(ms.length / 2)]} ms, slowest ${ms.at(-1)} ms. A turn makes two.
- Patient conversation ends **${closingState(patient.session)}** (${cost(patient.session)}). Rushed conversation ends **${closingState(rushed.session)}** (${cost(rushed.session)}).

| Kind | Student line | Signals found | Distress | As labelled |
| --- | --- | --- | --- | --- |
${rows.join("\n")}

## Patient student

${patient.log.join("\n")}

## Rushed student

${rushed.log.join("\n")}
`;
writeFileSync(new URL("../docs/EVAL.md", import.meta.url), report);
console.log(`${right}/${LINES.length} lines, false harm ${falseHarm}, patient ${closingState(patient.session)}, rushed ${closingState(rushed.session)}`);
