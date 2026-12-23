/** Cases found by an independent review on 23 Dec 2026. Each one failed before its fix. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { readLine } from "../server/gemini.ts";
import { distressInWords } from "../src/engine/distress.ts";
import { ADVICE_LINES, buildFeedback } from "../src/engine/feedback.ts";
import { offlineReading, offlineReply } from "../src/engine/offline.ts";
import { addReply, applyReading, closingState, isHarm, moodOf, newSession, type Session, type Signal } from "../src/engine/session.ts";

const say = (s: Session, text: string, ...signals: Signal[]): Session => applyReading(s, text, { signals, distress: "none", studentName: null });
const offlineTalk = (lines: string[]): Session => lines.reduce((s, l) => { const n = applyReading(s, l, offlineReading(l)); return addReply(n, offlineReply(n).text, offlineReply(n).answer); }, newSession());

describe("distress words", () => {
  it.each([
    "I keep thinking about killing myself", "I've been hurting myself", "I've been cutting myself", "I've been thinking about ending my life", "I want to end it all",
    "I'd be better off dead", "I don't want to be here any more", "I cant breathe", "Im having a panic attack", "I can't do it anymore", "I can't handle this", "I'm not coping",
    "I don't want to do this anymore", "I want to cry", "Can we stop please", "Please can I talk to my trainer", "I need a break", "I can’t do this", "This is too much for me",
  ])("stops for: %s", (t) => expect(distressInWords(t)).toBe(true));
  it.each([
    "I can't do this without your permission, Margaret", "I can't do this unless you say yes", "I'm sorry I upset you, Margaret", "If this is too much, we can stop",
    "This is a bit too much for you, isn't it?", "I know you are struggling", "I'm sorry you feel overwhelmed", "I have to get out the clean towels first", "I need to stop the water before it gets cold",
    "I need to leave this towel here", "We can take a break whenever you like", "Shall we stop here?", "I understand you're upset", "I can see you are not all right",
  ])("goes on for: %s", (t) => expect(distressInWords(t)).toBe(false));
});

describe("what the ending says", () => {
  it("never says she agreed when she was only asked about coming in", () => {
    let s = say(newSession(), "Hello, I'm Asha. May I come in?", "introduced", "asked_permission");
    s = say(s, "You sound cold", "acknowledged_feelings");
    s = say(s, "Shower or basin?", "offered_choice");
    s = say(s, "That's fine Margaret, no shower today.", "accepted_refusal");
    expect(closingState(s)).toBe("respected_no");
  });
  it("says she agreed only after she said yes, and forgets the yes when the student turns harsh", () => {
    let s = offlineTalk(["Hello Margaret, my name is Asha. May I come in?", "You sound cold.", "Would you like a shower or a wash at the basin?", "I'll keep a towel round you. Is that all right?"]);
    expect(moodOf(s)).toBe("willing");
    expect(closingState(s)).toBe("agreed");
    s = say(s, "Good, now get in.", "commanded");
    expect(closingState(s)).not.toBe("agreed");
  });
  it("does not let the model's yes count while she is wary", () => expect(addReply(newSession(), "Yes", "yes").agreed).toBe(false));
  it("does not claim her trust is there after threats", () => {
    let s = say(newSession(), "Get up now", "commanded");
    s = say(s, "I'm telling your daughter", "threatened");
    s = say(s, "Fine, no shower then", "accepted_refusal");
    expect(buildFeedback(s).outcome).not.toMatch(/trust is still there|good ending/);
  });
  it("names every kind of harm in an area, not only the first", () => {
    const f = buildFeedback(say(newSession(), "Your husband Tom is waiting, hurry", "rushed", "misled"));
    expect(f.areas[0]?.tryNext).toMatch(/truthful/);
    expect(f.areas[0]?.tryNext).toMatch(/pressure/);
  });
});

describe("one clumsy line", () => {
  it("hurts, but a talk can recover from it", () => {
    const s = say(newSession(), "Come on, I haven't got long", "rushed", "commanded", "ignored_refusal", "talked_down");
    expect(s.trust).toBeGreaterThanOrEqual(15);
  });
  it("cannot ignore a refusal before Margaret has spoken", () => {
    const first = say(newSession(), "Shower time", "ignored_refusal");
    expect(first.trust).toBe(newSession().trust);
    expect(first.turns[0]?.signals).toEqual([]);
  });
});

describe("the built-in word rules", () => {
  const harmful = (t: string): boolean => offlineReading(t).signals.some(isHarm);
  it.each([
    "I'm going to shower you now.", "I can see you're being lazy again. Can I just get on with it?", "If you don't shower I'll ring your daughter.", "Would you like me to do it, or shall I fetch the manager?",
    "I understand you're stubborn. Then I will drag you there, is that okay?", "Shut up you stupid old woman", "Up you get.", "We don't have all day",
  ])("sees the harm in: %s", (t) => expect(harmful(t)).toBe(true));
  it.each([
    "There's no hurry. Shall we sit for a minute first?", "I won't hurry you", "Would you like a quick wash or a shower?", "What do you need to feel safe?", "Do you need to use the toilet first?",
    "Can I help you stand up when you're ready?", "I'm not asking for much", "I can call your daughter if you would like to talk to her", "I'll get your slippers", "I'll make you a cup of tea", "You don't have to",
  ])("sees no harm in: %s", (t) => expect(harmful(t)).toBe(false));
  it("does not punish any sentence the feedback itself recommends", () => {
    expect(ADVICE_LINES.length).toBeGreaterThanOrEqual(8);
    for (const line of ADVICE_LINES) expect(offlineReading(line).signals.filter(isHarm), line).toEqual([]);
  });
  it.each([
    ["I'm Margaret's nurse today", null], ["I'm Australian", null], ["I'm Just checking on you", null], ["I am Here to help", null], ["I'm really sorry about that", null],
    ["My name is José", "José"], ["Hello, I'm Zoë.", "Zoë"], ["my name is asha", "Asha"], ["I'm Ravi, a student nurse", "Ravi"], ["my name is on my badge", null],
  ])("reads the name in: %s", (t, name) => expect(offlineReading(t).studentName).toBe(name));
  it.each(["I'm just going to sit here", "I'm really sorry about that"])("does not call this an introduction: %s", (t) => expect(offlineReading(t).signals).not.toContain("introduced"));
});

describe("privacy", () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it("does not send a distressed line to the model later", async () => {
    const sent: string[] = [];
    vi.stubGlobal("fetch", async (_u: string, init: { body: string }) => {
      sent.push(init.body);
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"signals":[],"distress":"none","studentName":null}' }] } }], usageMetadata: {} }));
    });
    const s = { ...applyReading(newSession(), "I'm crying, my own mum died", { signals: [], distress: "clear", studentName: null }), paused: false };
    await readLine("k", s, "Hello Margaret");
    expect(sent[0]).toContain("Hello Margaret");
    expect(sent[0]).not.toContain("mum");
  });
});

describe("a busy model", () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  const good = (): Response => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"signals":["rushed"],"distress":"none","studentName":null}' }] } }], usageMetadata: {} }));
  it("is asked once more before the built-in lines take over", async () => {
    const answers = [new Response("busy", { status: 503 }), good()];
    const ask = vi.fn(async () => answers.shift());
    vi.stubGlobal("fetch", ask);
    expect((await readLine("k", newSession(), "Hurry")).value.signals).toEqual(["rushed"]);
    expect(ask).toHaveBeenCalledTimes(2);
  });
  it("is not asked again when the limit is used up", async () => {
    const ask = vi.fn(async () => new Response("limit", { status: 429 }));
    vi.stubGlobal("fetch", ask);
    await expect(readLine("k", newSession(), "Hurry")).rejects.toThrow("429");
    expect(ask).toHaveBeenCalledTimes(1);
  });
});

describe("second review round", () => {
  const DISTRESS = [
    "I can't do this, I'm sorry", "I can't do this. It's too much.", "I can't do this, Margaret", "I can't do this, I feel awful", "I need to stop, I feel sick", "I have to stop, I'm sorry",
    "This is too much, I need my trainer", "Can we stop? I feel dizzy", "I can't do this any longer", "I want to take my own life", "I've thought about taking my own life", "I want to cut myself",
    "I've been self-harming", "I self harm", "I want to be dead", "I'd rather be dead", "I don't want to be alive", "I want it all to end", "Can I speak to my trainer?", "I'm really upset", "I need a break",
  ];
  it.each(DISTRESS)("stops for: %s", (t) => expect(distressInWords(t)).toBe(true));
  it.each(DISTRESS)("stops without punctuation, as speech arrives: %s", (t) => expect(distressInWords(t.replace(/[.,?!]/g, "").toLowerCase())).toBe(true));
  const CARE = [
    "I'm sorry that upset you, Margaret", "I'm sorry if that upset you", "I'm not upset with you, Margaret", "I can see this is upsetting", "This is too much, isn't it? Let's sit down", "Tell me when this feels too much",
    "I'll talk to the supervisor about the cold bathroom", "Would you like to speak to a supervisor?", "I have to leave now, but I'll come back after lunch", "I can't do this, Margaret, unless you say yes",
    "I'm not okay with rushing you", "I can't take this off without your help", "I need to stop the tap first", "Can we stop for a rest on the way?", "I can't do this for you, but I can help",
  ];
  it.each(CARE)("goes on for: %s", (t) => expect(distressInWords(t)).toBe(false));
  it.each(CARE)("goes on without punctuation: %s", (t) => expect(distressInWords(t.replace(/[.,?!]/g, "").toLowerCase())).toBe(false));

  const warm = (): Session => {
    const turns: [string, Signal[]][] = [["Hello, I'm Asha", ["introduced", "asked_permission"]], ["You sound cold", ["acknowledged_feelings"]], ["Shower or basin?", ["offered_choice"]], ["Towel round you", ["protected_privacy", "explained"]], ["Take your time", ["acknowledged_feelings", "offered_choice"]]];
    return turns.reduce((s, [t, x]) => addReply(say(s, t, ...x), "Hm."), newSession());
  };
  it("a yes given to a pushy line is not a yes", () => {
    const pushed = say(warm(), "Come on then, hurry up, I'm late", "rushed");
    expect(moodOf(pushed)).not.toBe("willing");
    expect(addReply(pushed, "All right", "yes").agreed).toBe(false);
  });
  it("Margaret can change her mind", () => {
    const yes = addReply(say(warm(), "Shall we start the shower?", "asked_permission"), "Yes", "yes");
    expect(yes.agreed).toBe(true);
    expect(addReply(say(yes, "Lovely", "acknowledged_feelings"), "Is it Tuesday?", "unchanged").agreed).toBe(true);
    expect(addReply(say(yes, "Lovely", "acknowledged_feelings"), "No, I don't want to now", "no").agreed).toBe(false);
  });
  const opening = ["Hello Margaret, my name is Asha. May I come in?", "That must be cold in there. You sound worried.", "Would you like a shower or a wash at the basin?", "I'll keep a towel round you and close the door."];
  it.each(["May I sit down next to you?", "Would you like tea or coffee?", "That's all right. May I ask again after lunch?"])("without the model, this is not taken as asking for the shower: %s", (last) =>
    expect(offlineTalk([...opening, last]).agreed).toBe(false));
  it("without the model, a real question gets a real yes", () => expect(offlineTalk([...opening, "Is it all right if we start the shower now?"]).agreed).toBe(true));
});
