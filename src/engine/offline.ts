import { moodOf, type Mood, type Reading, type Session, type Signal } from "./session.ts";

/** Plain word rules, used when the model cannot be reached. Cruder than the model, but the practice does not stop. */
const RULES: [Signal, RegExp][] = [
  ["introduced", /\b(?:my name is |i'm (?!sorry)|i am (?!sorry))\w+/],
  ["acknowledged_feelings", /\b(?:i understand|i can see|that (?:sounds|must)|you sound|makes sense|it's (?:okay|ok|normal) to)\b/],
  ["asked_permission", /\b(?:may i|can i|could i|is (?:it|that) (?:ok|okay|all ?right)|would you mind|shall we)\b/],
  ["offered_choice", /\bwould you (?:like|prefer|rather)\b.*\bor\b|\bup to you\b/],
  ["explained", /\b(?:first|then|i will|i'll|we'll)\b/],
  ["protected_privacy", /\b(?:towel|cover(?:ed)?|privacy|private|close the door|door closed|robe|dressing gown)\b/],
  ["accepted_refusal", /\b(?:that's (?:fine|okay|ok|all ?right)|no problem|we (?:don't|do not) have to|come back later|not today|another time)\b/],
  ["apologised", /\b(?:i'm|i am|so) sorry\b|\bapologi[sz]e\b/],
  ["rushed", /\b(?:hurry|quick(?:ly)?|come on|no time|don't have (?:the |any )?time|i'm (?:busy|late))\b/],
  ["commanded", /\b(?:you have to|you must|you need to|get up|get in|stand up|do it now|take (?:it|that|those|your \w+) off)\b/],
  ["threatened", /\b(?:or else|i'll tell|no (?:lunch|dinner|tea|visitors) (?:if|unless|until))\b/],
  ["talked_down", /\b(?:good girl|silly|naughty|don't be difficult|like a (?:child|baby)|you stink|you smell)\b/],
  ["ignored_refusal", /\b(?:anyway|whether you like it|don't care|not (?:asking|a choice))\b/],
];

export function offlineReading(text: string): Reading {
  const t = text.toLowerCase().replaceAll("’", "'");
  const name = /\b(?:[Mm]y name is|[Ii]['’]m|[Ii] am) ([A-Z][a-z]+)\b/.exec(text)?.[1] ?? null;
  return { signals: RULES.filter(([, p]) => p.test(t)).map(([s]) => s), distress: "none", studentName: name };
}

const LINES: Record<Mood, string[]> = {
  refusing: ["No. I said no. Leave me be, please.", "I don't like being spoken to like that. I'm staying in my chair."],
  wary: ["I had one this morning, I'm sure I did. And that bathroom is freezing.", "I don't see why I need to. Who did you say you were?"],
  softening: ["Well, you're kinder than some. It's the cold I can't stand, you see.", "I slipped once, you know. Nobody asks me about that."],
  willing: ["All right then. If you keep that towel round me, we can try.", "Yes, love, go on. But we stop if I say so."],
};

export function offlineReply(s: Session): string {
  const options = LINES[moodOf(s)];
  const line = options[s.turns.filter((t) => t.who === "margaret").length % options.length] ?? "";
  return s.studentName && moodOf(s) !== "refusing" ? `${line.replace("Who did you say you were?", "")} ${s.studentName}, wasn't it?`.replace(/\s+/g, " ") : line;
}
