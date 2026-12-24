/** A configured model that fails must pause the talk. The word rules are far too weak to stand in for it. */
import type { AddressInfo } from "node:net";
import { describe, expect, it, vi } from "vitest";
import { app } from "../server/index.ts";
import { addReply, applyReading, newSession, type Session } from "../src/engine/session.ts";
import { takeTurn, type Voice } from "../src/engine/turn.ts";

const tokens = { input: 100, output: 10 };
const good: Voice = {
  read: async () => ({ value: { signals: ["asked_permission"], distress: "none", studentName: null }, tokens }),
  reply: async () => ({ value: { text: "Hm.", answer: "unchanged" }, tokens }),
};
const down = async (): Promise<never> => { throw new Error("down"); };
const midTalk = (): Session => addReply(applyReading(newSession(), "Hello Margaret", { signals: ["introduced"], distress: "none", studentName: "Asha" }), "Who?", "unchanged");

describe("when the configured model fails", () => {
  it.each([["reading", { ...good, read: down }, { input: 0, output: 0 }], ["reply", { ...good, reply: down }, tokens]] as const)(
    "a failed %s pauses: no reply, no mark, no change of trust", async (_n, voice, spent) => {
      const before = midTalk();
      const r = await takeTurn(before, "You have to shower now or else", voice);
      expect(r).toMatchObject({ reply: null, lost: true, offline: false });
      // Only what the model already charged for is added.
      expect(r.session).toEqual({ ...before, tokens: spent });
    });

  it("still stops for distress first, without waiting for the model", async () => {
    const read = vi.fn(down);
    const r = await takeTurn(midTalk(), "I'm having a panic attack", { read, reply: down });
    expect(r.session.paused).toBe(true);
    expect(r.lost).toBeUndefined();
    expect(read).not.toHaveBeenCalled();
  });

  it("takes the same line on the next try", async () => {
    const lost = await takeTurn(midTalk(), "Shall we start?", { ...good, reply: down });
    const again = await takeTurn(lost.session, "Shall we start?", good);
    expect(again.reply).toBe("Hm.");
    expect(again.session.turns.filter((t) => t.text === "Shall we start?")).toHaveLength(1);
  });
});

describe("the page can ask whether there is a model", () => {
  it.each([["without a key", null, false], ["with a model", good, true]] as const)("%s", async (_n, voice, model) => {
    const server = app(voice);
    await new Promise<void>((done) => { server.listen(0, "127.0.0.1", done); });
    try {
      const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/mode`);
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ model });
    } finally { server.close(); }
  });
});
