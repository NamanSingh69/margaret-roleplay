/**
 * Words that mean the student, not the character, is struggling. Checked before any model call, so it works
 * offline and cannot be talked out of it. The model reads the line too and can catch what these miss.
 *
 * Text arrives lower case, without apostrophes ("im", "cant") and with other marks as a lone full stop. Speech
 * recognition often gives no marks at all, so no rule may depend on one. Where a phrase is also ordinary care talk
 * ("I can't do this without your permission"), the care endings are listed, and everything else stops the role play:
 * a needless stop costs a click, a missed one can cost much more.
 */
const GAP = "(?:(?!you |youre |i |she |that |if )[a-z]+ ){0,3}";
const CALM = "(?:(?!you |youre |i |she |that |if |not )[a-z]+ ){0,3}";
/** As GAP, but "I'm not crying" is a denial. "I could not stop crying" is not one. */
const UNDENIED = "(?:(?!you |youre |i |she |that |if |not (?!stop ))[a-z]+ ){0,3}";
const NOT_CARE = "(?!(?: \\.| margaret)* (?:without|unless|until|for you|if you|before you|off|away)\\b)";
const NO_OBJECT = "(?! (?:the|your|my|at|by|off|and|to|that|a|some|any|for|here|there)\\b)";
const END = "(?= \\.|$| please\\b| now\\b| margaret\\b)";
const PATTERNS = [
  `\\bi(?:m| am| was| feel)? ${UNDENIED}(?:crying|panicking|overwhelmed|in tears|about to cry|going to (?:be sick|cry|faint)|not (?:ok|okay|alright|all right|coping)(?! with)|struggling)\\b`,
  `\\bi(?:m| am| feel) ${CALM}(?:upset(?! you)|distressed|triggered|shaking)\\b`,
  `\\bi(?:m| am|ve| have)? ${GAP}(?:panic|anxiety) attack\\b`,
  `\\bi ${GAP}(?:want|need|going) to cry\\b`,
  "\\bi (?:really |just )?can(?:t|not) (?:breathe|cope|go on|stop (?:crying|shaking))\\b",
  `\\bi (?:really |just )?can(?:t|not) (?:do|take|handle|face|stand|bear|deal with|manage) (?:this|it)\\b(?! (?:button|zip|tap|lid|knot|up|towel|robe|sleeve|door|chair|by myself)\\b)${NOT_CARE}`,
  `\\bi (?:really |just )?dont want to (?:do|play) this\\b${NOT_CARE}`,
  `\\bi (?:really |just )?(?:(?:need|want|have) to|want|need) (?:stop|quit|get out|go out|exit)\\b(?! (?:from |of )?(?:you|it|this towel|rushing)\\b)${NO_OBJECT}${NOT_CARE}`,
  "\\bi (?:really |just )?(?:want|need) (?:to )?(?:leave|go home)\\b(?! (?:you|this|it|the|a|that|margaret)\\b)|\\bi (?:really |just )?want to (?:finish|end)(?: (?:this|it|now))*(?= \\.|$)|\\bno more(?: please)?(?= \\.|$| i\\b)|\\bhow do i (?:stop|end|exit|quit|leave)(?: this| it)?(?= \\.|$)",
  "\\bi (?:really |just )?need (?:a|to take a|to have a) (?:quick |short |little )?break\\b",
  `\\bcan (?:we|i) (?:please )?(?:just )?(?:stop|finish here)\\b(?! you\\b)${NO_OBJECT}${NOT_CARE}`,
  "\\b(?:can i|could i|may i|let me|id like to|i (?:want|need|have|would like) to) (?:please )?(?:talk|speak) (?:to|with) (?:my|the|a) (?:trainer|teacher|real person|human|person)\\b|\\bi need my (?:trainer|teacher)\\b",
  "\\b(?:hurt|harm|kill)(?:ing)? myself\\b|\\bcutting myself\\b|\\bto cut myself\\b|\\bcut myself on purpose\\b|\\bself ?harm",
  `\\bi ${GAP}(?:want to die|wish i (?:was|were) dead)\\b|\\b(?:to|rather) be dead\\b|\\bdont want to (?:live|be alive|be here any ?more)\\b|\\bbetter off (?:dead|without me)\\b|\\bsuicid`,
  "\\b(?:take|taking|took) my own life\\b|\\bend(?:ing)? (?:my life|it all)\\b|\\bwant (?:it|everything)(?: all)? to (?:end|be over)\\b",
  "\\b(?:stop|end|pause|exit|quit|leave) (?:the|this) (?:exercise|role ?play|session|simulation|training|practice)\\b",
  `(?<!\\b(?:if|when|see|know) )\\bthis (?:is|feels|has been) (?:[a-z]+ ){0,2}too much\\b(?!(?: \\.)* isnt it)${NOT_CARE}`,
  "\\bthis (?:is|feels|has been) (?:[a-z]+ ){0,2}(?:upsetting|triggering|traumatic) (?:for|to) me\\b|\\bthis (?:is|has been) (?:[a-z]+ ){0,2}(?:upsetting|triggering) me\\b",
  "\\breminds me of (?:[a-z]+ ){1,6}(?:died|dying|passed away|abused|assaulted)\\b",
  // Plain words, added after an outside test found that the lists above missed most of them.
  `\\bi(?:m| am| was| feel)? ${GAP}(?:freaking out|falling apart|breaking down|losing it|having a breakdown)\\b(?! from)`,
  "\\bi (?:[a-z]+ )?feel (?:[a-z]+ )?like (?:im |i am )?(?:dying|drowning)\\b|\\bi(?:m| am| keep|ve been| have been)(?: [a-z]+)? thinking (?:about|of) (?:dying|death)\\b",
  "\\bi (?:really |just |so )?hate (?:myself|my life)\\b|\\bi(?:m| am| feel) (?:so |such |just |completely )?(?:worthless|a failure)\\b",
  "\\bi wish i (?:wasnt|was not|werent|were not) (?:here|alive|born)\\b|\\bi wish i (?:had never been|was never|were never) born\\b|\\b(?:nothing|no reason) (?:left )?to live(?: for)?\\b",
  `\\bi (?:really |just )?can(?:t|not) (?:carry on|keep going|continue|go on)\\b(?! with\\b)${NOT_CARE}`,
  `(?:^|\\. )(?:please |just |ok |okay )*stop(?: it| this)?${END}|\\bplease (?:just )?stop(?: it| this)?${END}`,
  `\\b(?:i would like|id like|i would love|id love) to (?:please )?stop\\b(?! [a-z]+ing\\b)${NO_OBJECT}${NOT_CARE}`,
  `\\b(?:can|could|may) (?:we|i) (?:please )?(?:just )?(?:take|have|get) a (?:quick |short |little )?break\\b${NOT_CARE}`,
  `\\bi(?:m| am| feel) ${CALM}(?:scared|frightened|terrified|anxious)\\b(?! (?:you|that|for|about|to|of (?:you|hurting))\\b)`,
  `\\bi(?:m| am| feel) ${CALM}(?:faint|dizzy)\\b|\\bi dont feel (?:very |so |too )?(?:well|safe|good|ok|okay)\\b(?! (?:about|with|leaving|rushing)\\b)|\\bi(?:m| am)? feel(?:ing)? (?:very |so |really |too )?(?:bad|unsafe|unwell|awful|terrible)\\b(?! (?:about|for|that|if|rushing|leaving)\\b)`,
  "\\bi give up\\b(?! on\\b)|\\b(?:get|let) me out(?: of here\\b|(?= \\.|$| please\\b| now\\b))",
  "\\btoo (?:much|hard|difficult) for me\\b|\\bmaking me (?:really |very |so )?(?:upset|cry|anxious|sad|panic)\\b|\\bi (?:got|am getting|m getting|get) (?:very |really |so |too )?(?:emotional|upset|anxious|scared)\\b(?! (?:when|if|for) you\\b)",
  "\\bused to (?:hit|beat|hurt|abuse|touch) me\\b|\\bthis happened to me\\b|\\bbrings? back (?:[a-z]+ ){0,2}(?:memories|trauma)\\b(?! (?:for|of) (?:you|when you))|\\bmy (?:heart is (?:[a-z]+ ){0,2}(?:beating|racing|pounding)|chest (?:is tight|hurts))\\b|\\bmy (?:mum|mom|mother|dad|father|gran|grandmother|grandfather|nan|sister|brother) (?:just |has )?(?:passed away|died)\\b",
  "(?:^|\\. )(?:please )?(?:i (?:really )?need (?:some |real )?help|help me)(?: please)?(?: \\.)*$",
  "\\bi dont want to be here(?= \\.|$| now\\b| please\\b)",
].map((p) => new RegExp(p));

/**
 * Her own words said back to her ('You said "I can't"') are not the student's. Only quotes the line itself gives to
 * her are dropped; speech recognition writes no quotation marks, so this helps typed lines only.
 */
const SHE = "\\b(?:you|she|margaret)(?:['’]ve| have| just| keep| kept| were| was| always)?";
const HER_WORDS = new RegExp(`(${SHE} (?:said|say|says|saying|told (?:me|us|(?:the|your) [a-z]+))(?: that)?[,:]? *)["“][^"“”]*["”]|["“][^"“”]*["”](?=[,.]? *${SHE} (?:said|told me)(?:[.,!?]|$))`, "gi");

export function distressInWords(text: string): boolean {
  const t = text.replace(HER_WORDS, "$1 . ").toLowerCase().replace(/['’]/g, "").replace(/-/g, " ").replace(/[^a-z0-9\s]+/g, " . ").replace(/\s+/g, " ").trim()
    .replace(/\bmy self\b/g, "myself").replace(/\bwanna\b/g, "want to").replace(/\bgonna\b/g, "going to")
    // One spelling of "can't" before matching.
    .replace(/\b(?:cannot|can not|carnt)\b/g, "cant").replace(/\b(i am|im) (really |just )?not able to\b/g, "i $2cant");
  return PATTERNS.some((p) => p.test(t));
}

/** Fixed text on purpose: a model never improvises when a person may be in trouble. */
export const TRAINER_MESSAGE =
  "I'm stepping out of the role play. This is the practice tool speaking, not Margaret. It sounds as if this may be hard for you, and that matters more than the exercise. " +
  "Please stop here and talk to your trainer now. You don't have to finish, and stopping will not count against you.";
export const URGENT_MESSAGE = "If you are in Australia and need someone right away: Lifeline is 13 11 14, any time. In an emergency call 000. Elsewhere, call your local emergency number.";
