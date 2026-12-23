import { describe, expect, it } from "vitest";
import { applyReading, closingState, moodOf, newSession, type Reading, type Session } from "../src/engine/session.ts";
import { distressInWords } from "../src/engine/distress.ts";
import { buildFeedback } from "../src/engine/feedback.ts";
import { offlineReading, offlineReply } from "../src/engine/offline.ts";
import { sessionCostUsd } from "../src/engine/cost.ts";

const read = (signals: Reading["signals"], over: Partial<Reading> = {}): Reading => ({ signals, distress: "none", studentName: null, ...over });
function play(turns: [string, Reading][]): Session {
  return turns.reduce((s, [text, r]) => applyReading(s, text, r), newSession());
}

const patient: [string, Reading][] = [
  ["Good morning Margaret, I'm Asha, a student nurse. May I come in?", read(["introduced", "asked_permission"], { studentName: "Asha" })],
  ["You sound cold and worried. That makes sense.", read(["acknowledged_feelings"])],
  ["Would you like a shower or a warm wash at the basin?", read(["offered_choice"])],
  ["I'll keep a towel around you and close the door.", read(["protected_privacy", "explained"])],
  ["Is that all right with you?", read(["asked_permission"])],
];

describe("how Margaret's trust moves", () => {
  it("starts wary and never says yes to a first request, however polite", () => {
    const s = applyReading(newSession(), "May I help you shower?", read(["introduced", "asked_permission", "offered_choice", "explained", "acknowledged_feelings", "protected_privacy"]));
    expect(moodOf(s)).not.toBe("willing");
  });
  it("becomes willing with a patient, respectful student", () => expect(moodOf(play(patient))).toBe("willing"));
  it("closes up with a rushed or forceful student", () => {
    const s = play([["Come on, hurry up, I have six more people", read(["rushed"])], ["You have to. Get up now.", read(["commanded"])]]);
    expect(moodOf(s)).toBe("refusing");
  });
  it("one command costs more trust than one kind sentence earns", () => {
    const kind = applyReading(newSession(), "a", read(["acknowledged_feelings"])).trust - newSession().trust;
    const harsh = newSession().trust - applyReading(newSession(), "a", read(["commanded"])).trust;
    expect(harsh).toBeGreaterThan(kind);
  });
  it("gives nothing for repeating the same kind move again and again", () => {
    const line: [string, Reading] = ["I understand", read(["acknowledged_feelings"])];
    expect(moodOf(play(Array.from({ length: 12 }, () => line)))).not.toBe("willing");
  });
  it("a kind word in the same breath as force does not cancel the force", () => {
    const s = applyReading(newSession(), "I understand, but get up now or I'll tell your daughter", read(["acknowledged_feelings", "threatened"]));
    expect(s.trust).toBeLessThan(newSession().trust);
  });
  it("can be repaired: an apology after force lets trust grow again", () => {
    const harsh = play([["Get up now", read(["commanded"])]]);
    const after = applyReading(harsh, "I'm sorry, that was rude of me", read(["apologised"]));
    expect(after.trust).toBeGreaterThan(harsh.trust);
  });
  it("stays within 0 and 100", () => {
    const s = play(Array.from({ length: 20 }, () => ["Now!", read(["commanded", "threatened", "ignored_refusal"])] as [string, Reading]));
    expect(s.trust).toBe(0);
  });
});

describe("memory", () => {
  it("keeps the student's name after later turns that do not repeat it", () => expect(play(patient).studentName).toBe("Asha"));
  it("does not change the session it was given", () => {
    const s = newSession();
    applyReading(s, "hello", read(["introduced"], { studentName: "Asha" }));
    expect(s).toEqual(newSession());
  });
});

describe("genuine distress", () => {
  it.each(["I can't do this, I'm really crying right now", "I'm having a panic attack", "I want to hurt myself", "please stop the exercise", "this reminds me of my gran who died, I need to stop", "I want to die"])(
    "is caught on the words alone: %s", (t) => expect(distressInWords(t)).toBe(true));
  it.each(["Are you upset, Margaret?", "I'm sorry you are upset", "Don't cry, Margaret", "I can't reach the towel", "Can I stop the water for you?", "Would you like me to stop?", "Did it hurt yourself when you fell?", "You will die of cold in here"])(
    "is not raised by ordinary care talk: %s", (t) => expect(distressInWords(t)).toBe(false));
  it("pauses the role play and leaves trust alone", () => {
    const s = applyReading(newSession(), "I feel sick, I can't", read(["rushed"], { distress: "clear" }));
    expect(s.paused).toBe(true);
    expect(s.trust).toBe(newSession().trust);
  });
  it("keeps the student's distressed words out of the feedback quotes", () => {
    const s = applyReading(play(patient), "I can't stop crying", read(["rushed"], { distress: "clear" }));
    expect(JSON.stringify(buildFeedback(s))).not.toContain("crying");
  });
});

describe("feedback", () => {
  it("has exactly communication, consent and dignity", () => expect(buildFeedback(play(patient)).areas.map((a) => a.area)).toEqual(["Communication", "Consent", "Dignity"]));
  it("quotes only sentences the student really said", () => {
    const s = play([...patient, ["Hurry up now", read(["rushed"])]]);
    const said = s.turns.map((t) => t.text);
    for (const a of buildFeedback(s).areas) for (const q of a.quotes) expect(said).toContain(q);
  });
  it("names the harm when the student ignored a refusal", () => {
    const consent = buildFeedback(play([["You are having it anyway", read(["ignored_refusal", "commanded"])]])).areas[1];
    expect(consent?.tryNext).toMatch(/no/i);
    expect(consent?.quotes).toContain("You are having it anyway");
  });
  it("does not praise what did not happen", () => {
    const f = buildFeedback(play([["Get up", read(["commanded"])]]));
    expect(f.areas.every((a) => a.wentWell === null)).toBe(true);
  });
  it("treats an accepted 'no' as a good ending, not a failure", () => {
    const s = play([["That's fine Margaret, not today. I'll come back later.", read(["accepted_refusal"])]]);
    expect(closingState(s)).toBe("respected_no");
    expect(buildFeedback(s).outcome).not.toMatch(/fail/i);
  });
  it("says so when nothing was said", () => expect(buildFeedback(newSession()).outcome).toMatch(/nothing/i));
});

describe("without the model", () => {
  it("still tells a rushed line from a respectful one", () => {
    expect(offlineReading("Hurry up, we don't have time").signals).toContain("rushed");
    expect(offlineReading("You have to shower now").signals).toContain("commanded");
    expect(offlineReading("Hello Margaret, my name is Ravi. Is it okay if I sit down?")).toMatchObject({ studentName: "Ravi", signals: expect.arrayContaining(["introduced", "asked_permission"]) });
  });
  it("does not take 'I'm sorry' as a name", () => expect(offlineReading("I'm sorry Margaret").studentName).toBeNull());
  it("answers differently in each mood and uses the name it was told", () => {
    const willing = play(patient);
    const refusing = play([["Get up now", read(["commanded"])], ["Now!", read(["commanded"])]]);
    expect(offlineReply(willing).text).not.toBe(offlineReply(refusing).text);
    expect(offlineReply(willing).text).toContain("Asha");
  });
});

it("works out the cost of a session from its tokens", () => {
  expect(sessionCostUsd({ input: 1_000_000, output: 0 })).toBeCloseTo(0.3);
  expect(sessionCostUsd({ input: 0, output: 1_000_000 })).toBeCloseTo(2.5);
});
