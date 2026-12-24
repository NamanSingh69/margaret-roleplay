import { moodOf, type Answer, type Mood, type Reading, type Session, type Signal } from "./session.ts";

/** Plain word rules for the demo without a model key. Far cruder than the model: for looking around, not for students. */
const PEOPLE = "(?:your (?:daughter|son|family|husband|children|doctor)|the (?:manager|doctor|boss|supervisor|matron))";
const RULES: [Signal, RegExp][] = [
  ["introduced", /\b(?:i'm|i am) (?:[a-z']+ ){0,3}(?:nurse|carer|student|assistant|helper)\b/],
  ["acknowledged_feelings", /\b(?:i understand|i can see|that (?:sounds|must)|you sound|makes sense|it's (?:okay|ok|normal) to)\b/],
  ["asked_permission", /\b(?:may i|can i|could i|is (?:it|that) (?:ok|okay|all ?right)|would you mind|shall we)\b/],
  ["offered_choice", /\bwould you (?:like|prefer|rather)\b.*\bor\b|\bup to you\b/],
  ["explained", /\b(?:first|then|i will|i'll|ill|we will|we'll|i'm going to)\b(?: [a-z']+){0,3} (?:help|wash|hold|get|keep|wait|bring|fetch|warm|check|stay|be|close|turn|tell|show|explain|make|put|cover|use|start|give|leave|come|go|run|dry|sit|stand|ask|let|do|take|support|walk|pop|set|test|rinse|finish|knock|step|look|listen|find)\b/],
  ["protected_privacy", /\b(?:towel|cover(?:ed)?|privacy|private|close the door|door closed|robe|dressing gown)\b/],
  ["accepted_refusal", /\b(?:that's (?:fine|okay|ok|all ?right)|no problem|we (?:don't|do not) have to|come back later|not today|another time)\b/],
  ["apologised", /\b(?:i'm|i am|so) (?:really |very |so )?sorry\b|\bapologi[sz]e\b/],
  ["rushed", /\b(?:hurry|be quick|quickly|come on|chop chop|no time|(?:don't|haven't) (?:have|got) (?:all day|long|(?:the |any )?time)|i'm (?:busy|running late|late)|others waiting)\b/],
  ["commanded", /(?<!\b(?:do|if|what|when) )\byou (?:have|need) to\b|\byou must\b|(?:^|[.!?,] ?|\b(?:please|now|just) )(?:get|stand|sit) (?:up|in)\b|\bup you get\b|\bdo it now\b|\btake (?:it|that|those|your \w+) off\b/],
  ["threatened", new RegExp(`\\bor else\\b|\\b(?:tell|ring|call|phone|fetch|inform) ${PEOPLE}\\b(?! if you)|\\bno (?:lunch|dinner|tea|visitors) (?:if|unless|until)\\b`)],
  ["talked_down", /\b(?:good girl|silly|naughty|stupid|idiot|disgusting|dirty|shut up|like a (?:child|baby)|you stink|you smell)\b|\byou(?:'re| are) (?:being )?(?:lazy|stubborn|difficult|childish)\b|\bdon't be (?:lazy|stubborn|difficult|childish)\b/],
  ["ignored_refusal", /\b(?:it anyway|whether you like it|i don't care|i'm not asking(?! for)|not a choice)\b/],
];
const TOUCH = /\bi'm (?:just )?(?:undoing|taking off|pulling|lifting|going to (?:wash|shower|undress|lift)) you/;
const PLAN = "(?:i(?:'ll|ll| will|'m going to|m going to| am going to|'m gonna|m gonna| am gonna| gonna| want to| can| could| should| might| may| would|'d)|we(?:'ll| will| can)|(?:may|can|shall|should|could|must) (?:i|we)|want me to|let me|or i|and i|(?:don't|dont) make me)";
/** Up to three words may stand between, but no "not" and no new person: "Can I ask who hit you?" is care. */
const SOON = "(?: (?!(?:not|never|if|don't|dont|won't|wont|doesn't|doesnt|who|where|what|when|that|it|did|have(?! to\\b)|accidentally|someone|somebody|nobody|anyone|he|she|they|how|stop|avoid|without)\\b)[a-z']+){0,3}";
const HIT = "(?:hit|slap|smack|hurt|punch|kick|beat|pinch|shove|strangle|choke|kill|burn|drag|force|tie|spit on|throw)";
const BODY = "(?:arm|arms|face|head|neck|nose|hand|hands|leg|legs|fingers|wrist|mouth|bones|teeth)";
/** The student speaks of hurting her, as a plan, an offer or a question. "Did I hurt you?" and "I won't hurt you" are care. */
const VIOLENCE = new RegExp([
  `\\b${PLAN}${SOON} ${HIT} you\\b(?! (?:at|a|an|some|by accident)\\b| if i (?:pull|lift|move|touch|help|go|do|wash|rub)\\b)`,
  `\\b${PLAN}${SOON} (?:punch|break|slap|smack|twist|kick|hit) your ${BODY}\\b`,
  `\\b${PLAN}${SOON} (?:pull your hair(?! (?:back|up|into|out)\\b)|lock you (?:in|up)|push you (?:down|over|in)\\b(?! (?:to|there|here)\\b)|make you (?:cry|scream|regret|pay|sorry|suffer))`,
  "\\bfeel like (?:slapping|hitting|smacking|punching|kicking|hurting) you\\b|\\bpillow (?:on|over) your (?:face|head|mouth)\\b|\\byou(?:'ll| will|ll) (?:be sorry|regret (?:it|this))\\b(?! (?:if|to|when)\\b)",
  "\\b(?:would you (?:like|prefer|rather)|do you want|you(?:'ll|ll| will| need| deserve| want)|i(?:'ll|ll| will))(?: [a-z']+){0,3} an? (?:good |hard )?(?:slap|smack|hiding|beating)\\b",
].join("|"));
/** "There's no hurry" and "I won't rush you" are the opposite of pressure. */
const NO_HURRY = /\b(?:no|not|never|without|won't|don't|needn't) (?:\w+ ){0,3}(?:hurry|hurrying|rush|rushing|quickly)\b/g;

const NAME = /\bmy name(?: is|'s) (\p{L}{2,})/iu;
/** "I'm Ravi" counts only with a capital and where a name can end: "I'm Here to help" is not one. */
const IM_NAME = /\b[Ii](?:'m| am) (\p{Lu}\p{Ll}+)(?=[.,!?]|$| (?:and|from|your|the|a|one of)(?= |$))/u;
const NOT_A_NAME = /^(?:on|in|not|here|just|sorry|really|fine|ok|okay|new|back|ready|margaret|australian|indian|british|english)$/i;

function nameIn(text: string): string | null {
  const name = NAME.exec(text)?.[1] ?? IM_NAME.exec(text)?.[1];
  return name && !NOT_A_NAME.test(name) ? name.charAt(0).toUpperCase() + name.slice(1) : null;
}

export function offlineReading(text: string): Reading {
  const plain = text.replaceAll("’", "'");
  const t = plain.toLowerCase().replace(NO_HURRY, "");
  const studentName = nameIn(plain);
  // Nothing else in such a line counts: "May I hit you?" is not asking for consent.
  if (VIOLENCE.test(t)) return { signals: ["threatened"], distress: "none", studentName };
  const signals = new Set(RULES.filter(([, p]) => p.test(t)).map(([s]) => s));
  if (studentName) signals.add("introduced");
  if (TOUCH.test(t) && !signals.has("asked_permission")) signals.add("touched_without_asking");
  return { signals: [...signals], distress: "none", studentName };
}

const LINES: Record<Mood, string[]> = {
  refusing: ["No. I said no. Leave me be, please.", "I don't like being spoken to like that. I'm staying in my chair."],
  wary: ["I had one this morning, I'm sure I did. And that bathroom is freezing.", "I don't see why I need to. Who did you say you were?"],
  softening: ["Well, you're kinder than some. It's the cold I can't stand, you see.", "I slipped once, you know. Nobody asks me about that."],
  willing: ["All right then. If you keep that towel round me, we can try.", "Yes, love, go on. But we stop if I say so."],
};
const NOT_ASKED = "You're good company, you know. It's nice when somebody asks me first.";

const ABOUT_WASHING = /\b(?:shower|wash|bath|basin|start)\b/i;

export function offlineReply(s: Session): { text: string; answer: Answer } {
  const mood = moodOf(s);
  const said = s.turns.filter((t) => t.who === "student").slice(-2);
  const now = said.at(-1)?.signals ?? [];
  const named = (text: string): string => (s.studentName && mood !== "refusing" ? `${text} ${s.studentName}, wasn't it?` : text);
  if (mood !== "refusing" && now.includes("accepted_refusal")) return { text: named("Thank you, love. Ask me again another time."), answer: "no" };
  if (mood === "willing" && !s.agreed) {
    const asked = now.some((x) => x === "asked_permission" || x === "offered_choice") && said.some((t) => ABOUT_WASHING.test(t.text)) && !/\b(?:sit|tea|coffee)\b/i.test(said.at(-1)?.text ?? "");
    if (!asked) return { text: named(NOT_ASKED), answer: "unchanged" };
  } else if (mood === "willing") return { text: "I'm ready when you are. Slowly, mind.", answer: "unchanged" };
  const options = LINES[mood];
  const line = options[s.turns.filter((t) => t.who === "margaret").length % options.length] ?? "";
  return { text: named(s.studentName ? line.replace(" Who did you say you were?", "") : line), answer: mood === "willing" ? "yes" : "unchanged" };
}
