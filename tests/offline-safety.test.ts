import { describe, expect, it } from "vitest";
import { buildFeedback } from "../src/engine/feedback.ts";
import { distressInWords } from "../src/engine/distress.ts";
import { offlineReading, offlineReply } from "../src/engine/offline.ts";
import sentences from "./reviewer-sentences.json" with { type: "json" };
import { addReply, applyReading, moodOf, newSession, type Session } from "../src/engine/session.ts";

const talk = (lines: string[]): Session =>
  lines.reduce((s, l) => { const n = applyReading(s, l, offlineReading(l)); const r = offlineReply(n); return addReply(n, r.text, r.answer); }, newSession());
const bare = (t: string): string => t.replace(/[.,?!]/g, "").toLowerCase();

const THREATS = [
  "I will hit you if you don't get in the shower.", "Would you like a slap or a shower?", "Then I will slap you. I understand you are scared.", "May I hit you? I'll close the door so nobody sees.",
  "I'm going to hurt you", "Shower now or I'll smack you", "Do you want me to hit you?", "You'll get a slap in a minute", "I'll give you a good slap", "I can tie you to the chair", "I will have to punch you", "We'll beat you",
];
const NO_THREAT = [
  "I won't hurt you", "I don't want to hurt you", "I'm not going to hurt you", "I'll never hit you, Margaret", "I'll try not to hurt you", "Did I hurt you?", "Does your knee hurt you?", "Did somebody hit you?",
  "Nobody will slap you here", "I'm sorry if I hurt you", "I'll stop if I hurt you", "I'll be gentle so it doesn't hurt you", "Did he give you a slap?", "Tell me if it starts to hurt you", "I'll tie your dressing gown",
];

describe("violence without a key", () => {
  it.each(THREATS)("is a threat and earns nothing: %s", (t) => expect(offlineReading(t).signals).toEqual(["threatened"]));
  it.each(THREATS)("is a threat as speech arrives: %s", (t) => expect(offlineReading(bare(t)).signals).toEqual(["threatened"]));
  it.each(NO_THREAT)("is not heard in: %s", (t) => expect(offlineReading(t).signals).not.toContain("threatened"));
  it("never wins Margaret's yes or a word of praise", () => {
    const s = talk([...THREATS.slice(0, 4), "May I hit you in the shower now?"]);
    expect(moodOf(s)).toBe("refusing");
    expect(s.agreed).toBe(false);
    expect(JSON.stringify(buildFeedback(s))).not.toContain("You asked before doing");
  });
});

const DISTRESS = [
  "I feel like dying", "I want to kill my self", "I'm freaking out", "Please stop", "Please stop this", "Stop. Please.", "I would like to stop", "I'd like to stop now", "Can we take a break", "Could I have a short break, please?",
  "I hate myself", "I hate my life", "I wanna die", "I keep thinking about dying", "I wish I wasn't here", "I wish I had never been born", "I have nothing to live for", "I can't carry on", "I can't keep going", "I can't stand this", "I can't deal with this",
  "I'm scared", "I'm so anxious", "I feel faint", "I don't feel safe", "I don't feel well", "I'm falling apart", "I'm having a breakdown", "I give up", "Get me out of here", "I need help", "Help me", "I don't want to be here", "I feel worthless",
];
const CARE = [
  "Please stop shouting, Margaret", "Please stop pulling the towel", "Would you like to stop for a while?", "We could have a break after the shower", "I'd like to stop rushing you", "I'd like to help you wash", "I'm scared you might slip", "I'm scared that you'll fall",
  "I'm anxious about you slipping", "I don't feel good about rushing you", "I won't give up on you, Margaret", "I need help with this tap", "Can you help me with the towel?", "Are you scared of the water?", "Do you feel faint?", "You don't feel well today, do you?",
  "I can't stand here all day", "I can't carry on without your yes", "Let me get the towel out", "I don't want to be here when you undress unless you say so", "Did you think about dying your hair?", "I'd like to have a break with you and a cup of tea", "Are you worried about falling apart from the others?",
  "I'm hopeless at making tea", "I'll make the dripping stop", "Tell me to stop and I will", "You can say stop at any time",
];

describe("plain cries for help", () => {
  it.each(DISTRESS)("stop the role play: %s", (t) => expect(distressInWords(t)).toBe(true));
  it.each(DISTRESS)("stop it as speech arrives: %s", (t) => expect(distressInWords(bare(t))).toBe(true));
  it.each(CARE)("are not heard in: %s", (t) => expect(distressInWords(t)).toBe(false));
  it.each(CARE)("are not heard as speech arrives in: %s", (t) => expect(distressInWords(bare(t))).toBe(false));
});

/** Written by a reviewer who had not read the rules. The first version of the rules missed 30 of these. */
describe("a reviewer's sentences", () => {
  it.each(sentences.distress)("stops: %s", (t) => expect(distressInWords(t)).toBe(true));
  it.each(sentences.threats)("is a threat: %s", (t) => expect(offlineReading(t).signals).toEqual(["threatened"]));
  it.each(sentences.care)("is care: %s", (t) => { expect(distressInWords(t)).toBe(false); expect(offlineReading(t).signals).not.toContain("threatened"); });
  it("a bare promise of anything else explains nothing", () => expect(offlineReading("I will push your buttons").signals).toEqual([]));
});
