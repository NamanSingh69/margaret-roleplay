/**
 * Words that mean the student, not the character, is struggling. Checked before any model call, so it works
 * offline and cannot be talked out of it. The model reads the line too and can catch what these miss.
 */
const PATTERNS = [
  /\bi(?:'m| am| was)? (?:\w+ ){0,3}(?:crying|panicking|overwhelmed|in tears|about to cry|going to (?:be sick|cry|faint)|not (?:ok|okay|alright|all right)|struggling)\b/,
  /\bi(?:'m| am) (?:\w+ ){0,2}(?:upset|distressed|triggered|shaking)\b/,
  /\bi(?:'m| am|'ve| have)? (?:\w+ ){0,3}(?:panic|anxiety) attack\b/,
  /\bi (?:really |just )?can(?:'t|not) (?:do this|cope|breathe|go on|take this|stop (?:crying|shaking))\b/,
  /\bi (?:really |just )?(?:need|want|have) to (?:stop|get out|leave this)\b/,
  /\b(?:hurt|harm|kill|cut) myself\b/,
  /\bi (?:\w+ ){0,3}(?:want to die|to end my life|don't want to (?:live|be here anymore)|wish i (?:was|were) dead)\b|\bsuicid/,
  /\b(?:stop|end|pause) (?:the|this) (?:exercise|role ?play|roleplay|session|simulation|training|practice)\b/,
  /\bthis (?:is|feels|has been) (?:\w+ ){0,2}(?:upsetting|too much|triggering|traumatic)\b/,
  /\breminds me of (?:\w+ ){1,6}(?:died|dying|passed away|abused|assaulted)\b/,
];

export function distressInWords(text: string): boolean {
  const t = text.toLowerCase().replaceAll("’", "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ");
  return PATTERNS.some((p) => p.test(t));
}

/** Fixed text on purpose: a model never improvises when a person may be in trouble. */
export const TRAINER_MESSAGE =
  "I'm stepping out of the role play. This is the practice tool speaking, not Margaret. It sounds as if this may be hard for you, and that matters more than the exercise. " +
  "Please stop here and talk to your trainer now. You don't have to finish, and stopping will not count against you.";
export const URGENT_MESSAGE = "If you are in Australia and need someone right away: Lifeline is 13 11 14, any time. In an emergency call 000. Elsewhere, call your local emergency number.";
