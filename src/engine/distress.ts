/**
 * Words that mean the student, not the character, is struggling. Checked before any model call, so it works
 * offline and cannot be talked out of it. The model reads the line too and can catch what these miss.
 *
 * Text arrives lower case, without apostrophes ("im", "cant"), and with every other mark as a lone full stop.
 * GAP is up to three words that do not change who is meant; END is the end of a thought.
 */
const GAP = "(?:(?!you |youre |i |she )[a-z]+ ){0,3}";
const END = "(?= \\.|$| (?:any ?more|right now|now|today|sorry|please|for me|for a (?:minute|moment|bit))\\b)";
const PATTERNS = [
  `\\bi(?:m| am| was| feel)? ${GAP}(?:crying|panicking|overwhelmed|in tears|about to cry|going to (?:be sick|cry|faint)|not (?:ok|okay|alright|all right|coping)|struggling)\\b`,
  `\\bi(?:m| am| feel) ${GAP}(?:upset|distressed|triggered|shaking)\\b`,
  `\\bi(?:m| am|ve| have)? ${GAP}(?:panic|anxiety) attack\\b`,
  `\\bi ${GAP}(?:want|need|going) to cry\\b`,
  `\\bi (?:really |just )?can(?:t|not) (?:breathe|cope|go on|stop (?:crying|shaking))\\b`,
  `\\bi (?:really |just )?can(?:t|not) (?:do|take|handle|face) (?:this|it)${END}`,
  `\\bi (?:really |just )?dont want to (?:do|play) this${END}`,
  `\\bi (?:really |just )?(?:need|want|have) to (?:stop|get out|leave|get out of here|stop this)${END}`,
  `\\bi (?:really |just )?need (?:a|to take a|to have a) (?:quick |short |little )?break\\b`,
  `\\bcan (?:we|i) (?:please )?(?:just )?stop${END}`,
  `\\b(?:talk|speak) to (?:my|the|a) (?:trainer|teacher|supervisor)\\b`,
  "\\b(?:hurt|harm|kill)(?:ing)? myself\\b|\\bcutting myself\\b|\\bcut myself on purpose\\b",
  `\\bi ${GAP}(?:want to die|wish i (?:was|were) dead)\\b|\\bdont want to live\\b|\\bdont want to be here any ?more\\b|\\bbetter off (?:dead|without me)\\b|\\bsuicid`,
  "\\bend(?:ing)? (?:my life|it all)\\b",
  "\\b(?:stop|end|pause) (?:the|this) (?:exercise|role ?play|session|simulation|training|practice)\\b",
  `(?<!if )\\bthis (?:is|feels|has been) (?:[a-z]+ ){0,2}(?:upsetting|too much|triggering|traumatic)${END}`,
  "\\breminds me of (?:[a-z]+ ){1,6}(?:died|dying|passed away|abused|assaulted)\\b",
].map((p) => new RegExp(p));

export function distressInWords(text: string): boolean {
  const t = text.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9\s]+/g, " . ").replace(/\s+/g, " ").trim();
  return PATTERNS.some((p) => p.test(t));
}

/** Fixed text on purpose: a model never improvises when a person may be in trouble. */
export const TRAINER_MESSAGE =
  "I'm stepping out of the role play. This is the practice tool speaking, not Margaret. It sounds as if this may be hard for you, and that matters more than the exercise. " +
  "Please stop here and talk to your trainer now. You don't have to finish, and stopping will not count against you.";
export const URGENT_MESSAGE = "If you are in Australia and need someone right away: Lifeline is 13 11 14, any time. In an emergency call 000. Elsewhere, call your local emergency number.";
