/** The rules of the role play. The model reads the student's words and speaks for Margaret; this file decides what those words did. */
export const GOOD = ["introduced", "acknowledged_feelings", "explained", "asked_permission", "offered_choice", "protected_privacy", "accepted_refusal", "apologised"] as const;
export const HARM = ["rushed", "commanded", "threatened", "misled", "talked_down", "touched_without_asking", "ignored_refusal"] as const;
export const SIGNALS = [...GOOD, ...HARM] as const;
export const DISTRESS = ["none", "possible", "clear"] as const;

export type Good = (typeof GOOD)[number];
export type Harm = (typeof HARM)[number];
export type Signal = (typeof SIGNALS)[number];
export type Distress = (typeof DISTRESS)[number];
export type Mood = "refusing" | "wary" | "softening" | "willing";

export interface Reading { signals: Signal[]; distress: Distress; studentName: string | null }
export interface Turn { who: "student" | "margaret"; text: string; signals: Signal[]; distressed: boolean }
export interface Tokens { input: number; output: number }
export interface Session { trust: number; studentName: string | null; turns: Turn[]; paused: boolean; agreed: boolean; tokens: Tokens }

const START = 35;
/** The most one turn can earn or lose. Losing is faster, but one clumsy line can still be put right. */
const TURN_CAP = 14;
const LOSS_CAP = 20;
const GAIN: Record<Good, number> = { introduced: 6, acknowledged_feelings: 10, explained: 5, asked_permission: 8, offered_choice: 9, protected_privacy: 9, accepted_refusal: 10, apologised: 10 };
const LOSS: Record<Harm, number> = { rushed: 9, commanded: 16, threatened: 22, misled: 12, talked_down: 10, touched_without_asking: 15, ignored_refusal: 18 };

export const isHarm = (s: Signal): s is Harm => (HARM as readonly string[]).includes(s);
export const newSession = (): Session => ({ trust: START, studentName: null, turns: [], paused: false, agreed: false, tokens: { input: 0, output: 0 } });

/** How often the student has already made this move. */
const used = (s: Session, signal: Signal): number => s.turns.filter((t) => t.signals.includes(signal)).length;

export function applyReading(s: Session, text: string, reading: Reading): Session {
  // Someone in real distress is not being assessed: nothing they say then counts for or against them.
  if (reading.distress !== "none") return { ...s, paused: true, turns: [...s.turns, { who: "student", text, signals: [], distressed: true }] };
  // Before Margaret has spoken there is no refusal to ignore, whatever the reading says.
  const spoken = s.turns.some((t) => t.who === "margaret");
  const signals = [...new Set(reading.signals)].filter((x) => spoken || x !== "ignored_refusal");
  const harms = signals.filter(isHarm);
  const change = harms.length > 0
    ? -Math.min(LOSS_CAP, harms.reduce((sum, h) => sum + LOSS[h], 0))
    // The second time a move earns half and after that nothing, so a stock phrase cannot win her over.
    : Math.min(TURN_CAP, signals.reduce((sum, g) => sum + (isHarm(g) ? 0 : Math.floor(GAIN[g] * ([1, 0.5][used(s, g)] ?? 0))), 0));
  return {
    ...s,
    trust: Math.max(0, Math.min(100, s.trust + change)),
    studentName: s.studentName ?? (/^margaret\b/i.test(reading.studentName ?? "") ? null : reading.studentName),
    // A yes lasts only while the student stays kind and still means to go ahead.
    agreed: s.agreed && harms.length === 0 && !signals.includes("accepted_refusal"),
    turns: [...s.turns, { who: "student", text, signals, distressed: false }],
  };
}

/** What Margaret's line says about the shower or wash. A yes counts only while the rules say she is willing. */
export const ANSWERS = ["yes", "no", "unchanged"] as const;
export type Answer = (typeof ANSWERS)[number];
export const addReply = (s: Session, text: string, answer: Answer = "unchanged"): Session => ({ ...s, agreed: answer === "unchanged" ? s.agreed : answer === "yes" && moodOf(s) === "willing", turns: [...s.turns, { who: "margaret", text, signals: [], distressed: false }] });

export function moodOf(s: Session): Mood {
  if (s.trust < 30) return "refusing";
  if (s.trust < 55) return "wary";
  // Not asked, or pushed just now: then she never agrees, however well she was treated before.
  const pushed = s.turns.findLast((t) => t.who === "student")?.signals.some(isHarm) ?? false;
  return s.trust < 75 || pushed || used(s, "asked_permission") === 0 ? "softening" : "willing";
}

export type Closing = "nothing_said" | "agreed" | "respected_no" | "stopped_late" | "not_agreed";
export function closingState(s: Session): Closing {
  const lines = s.turns.filter((t) => t.who === "student" && !t.distressed);
  if (lines.length === 0) return "nothing_said";
  if (s.agreed) return "agreed";
  const lastNo = lines.findLastIndex((t) => t.signals.includes("accepted_refusal"));
  if (lastNo < 0 || lines.slice(lastNo).some((t) => t.signals.some(isHarm))) return "not_agreed";
  return moodOf(s) === "refusing" ? "stopped_late" : "respected_no";
}
