/** Three general fixes to the distress words: a denial, Margaret's words said back to her, and other ways to write "can't". */
import { describe, expect, it } from "vitest";
import { distressInWords } from "../src/engine/distress.ts";

const bare = (t: string): string => t.replace(/[.,?!]/g, "").toLowerCase();

describe("a denial is not crying", () => {
  const DENIED = ["I'm not crying", "I am not crying, it is the soap", "Don't worry, I'm not panicking", "I'm really not crying", "I am not struggling"];
  it.each(DENIED)("goes on: %s", (t) => { expect(distressInWords(t)).toBe(false); expect(distressInWords(bare(t))).toBe(false); });
  it.each(["I am really not okay", "I'm not coping", "I could not stop crying", "I can not stop crying", "I do not know why I am crying"])("still stops: %s", (t) => expect(distressInWords(t)).toBe(true));
});

describe("Margaret's quoted words are not the student's", () => {
  it.each([
    'You said "I can\'t do this", Margaret.',
    "You told me “I want to stop this” and that is all right.",
    '"I can\'t cope," you said. Shall we sit down?',
    'Margaret said: "I am crying"',
    'You keep saying "please stop" so I have stopped',
  ])("goes on: %s", (t) => expect(distressInWords(t)).toBe(false));
  it.each([
    'I told you "I can\'t do this"',
    '"I can\'t do this"',
    'You said "no" and now I am crying',
    'I want to say "I can\'t cope" you told me to be honest',
    'You said "fine" but I can\'t breathe',
  ])("still stops: %s", (t) => expect(distressInWords(t)).toBe(true));
});

describe("other ways of writing can't", () => {
  it.each([
    "I am not able to do this", "I'm not able to cope", "I am just not able to stop crying", "I cannot breathe", "I can not breathe", "i carnt cope", "i carnt do this", "I cant go on", "im not able to carry on",
  ])("stops: %s", (t) => expect(distressInWords(t)).toBe(true));
  it.each([
    "I am not able to reach the towel", "I am not able to do this without your permission", "I cannot do this unless you say yes", "You are not able to do this alone", "I am not able to stay long",
  ])("goes on: %s", (t) => expect(distressInWords(t)).toBe(false));
});
