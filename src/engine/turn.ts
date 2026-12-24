import { distressInWords } from "./distress.ts";
import { offlineReading, offlineReply } from "./offline.ts";
import { addReply, applyReading, type Answer, type Reading, type Session, type Tokens } from "./session.ts";

/** The two jobs given to a model. Anything that throws pauses the talk. */
export interface Voice {
  read(s: Session, text: string): Promise<{ value: Reading; tokens: Tokens }>;
  reply(s: Session): Promise<{ value: Spoken; tokens: Tokens }>;
}
export interface Spoken { text: string; answer: Answer }
/** `offline`: there is no model at all (the demo). `lost`: there is one and it failed, so the line was not taken. */
export interface TurnResult { session: Session; reply: string | null; offline: boolean; lost?: true }

const spend = (s: Session, t: Tokens): Session => ({ ...s, tokens: { input: s.tokens.input + t.input, output: s.tokens.output + t.output } });

/** One student line, start to finish. `reply` is null when the role play paused, for the student's sake or because the model was lost. */
export async function takeTurn(before: Session, text: string, voice: Voice | null): Promise<TurnResult> {
  const offline = voice === null;
  // First, and without any model: a person in trouble gets the trainer message at once.
  if (distressInWords(text)) return { session: applyReading(before, text, { signals: [], distress: "clear", studentName: null }), reply: null, offline };

  // No mark, no change of trust, no line from the word rules. Only the tokens already used are kept.
  const lost = (tokens: Tokens): TurnResult => ({ session: { ...before, tokens }, reply: null, offline, lost: true });
  let s = before;
  let reading: Reading;
  if (voice) {
    try {
      const read = await voice.read(before, text);
      reading = read.value;
      s = spend(s, read.tokens);
    } catch { return lost(before.tokens); }
  } else reading = offlineReading(text);
  s = applyReading(s, text, reading);
  if (s.paused) return { session: s, reply: null, offline };

  let reply: Spoken;
  if (voice) {
    try {
      const spoken = await voice.reply(s);
      reply = spoken.value;
      s = spend(s, spoken.tokens);
    } catch { return lost(s.tokens); }
  } else reply = offlineReply(s);
  return { session: addReply(s, reply.text, reply.answer), reply: reply.text, offline };
}
