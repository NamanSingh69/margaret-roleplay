import { distressInWords } from "./distress.ts";
import { offlineReading, offlineReply } from "./offline.ts";
import { addReply, applyReading, type Answer, type Reading, type Session, type Tokens } from "./session.ts";

/** The two jobs given to a model. Anything that throws is replaced by the word rules. */
export interface Voice {
  read(s: Session, text: string): Promise<{ value: Reading; tokens: Tokens }>;
  reply(s: Session): Promise<{ value: Spoken; tokens: Tokens }>;
}
export interface Spoken { text: string; answer: Answer }
export interface TurnResult { session: Session; reply: string | null; offline: boolean }

const spend = (s: Session, t: Tokens): Session => ({ ...s, tokens: { input: s.tokens.input + t.input, output: s.tokens.output + t.output } });

/** One student line, start to finish. `reply` is null when the role play paused for the student's sake. */
export async function takeTurn(before: Session, text: string, voice: Voice | null): Promise<TurnResult> {
  // First, and without any model: a person in trouble gets the trainer message at once.
  if (distressInWords(text)) return { session: applyReading(before, text, { signals: [], distress: "clear", studentName: null }), reply: null, offline: false };

  let offline = voice === null;
  let s = before;
  let reading = offlineReading(text);
  if (voice) {
    try {
      const read = await voice.read(before, text);
      reading = read.value;
      s = spend(s, read.tokens);
    } catch { offline = true; }
  }
  s = applyReading(s, text, reading);
  if (s.paused) return { session: s, reply: null, offline };

  let reply = offlineReply(s);
  if (voice && !offline) {
    try {
      const spoken = await voice.reply(s);
      reply = spoken.value;
      s = spend(s, spoken.tokens);
    } catch { offline = true; }
  }
  return { session: addReply(s, reply.text, reply.answer), reply: reply.text, offline };
}
