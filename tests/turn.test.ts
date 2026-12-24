import { request } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { app } from "../server/index.ts";
import { speakable } from "../server/gemini.ts";
import { newSession } from "../src/engine/session.ts";
import { takeTurn, type Voice } from "../src/engine/turn.ts";

const tokens = { input: 100, output: 10 };
const voice = (over: Partial<Voice> = {}): Voice => ({
  read: vi.fn(async () => ({ value: { signals: ["introduced" as const], distress: "none" as const, studentName: "Asha" }, tokens })),
  reply: vi.fn(async () => ({ value: { text: "Good morning, Asha.", answer: "unchanged" as const }, tokens })),
  ...over,
});
const down = async (): Promise<never> => { throw new Error("down"); };

describe("one turn", () => {
  it("reads the line, answers as Margaret and adds up both calls", async () => {
    const r = await takeTurn(newSession(), "Hello, I'm Asha", voice());
    expect(r).toMatchObject({ reply: "Good morning, Asha.", offline: false });
    expect(r.session.tokens).toEqual({ input: 200, output: 20 });
    expect(r.session.turns.map((t) => t.who)).toEqual(["student", "margaret"]);
  });
  it("answers from the trust AFTER this line, not before it", async () => {
    const v = voice({ read: async () => ({ value: { signals: ["commanded"], distress: "none", studentName: null }, tokens }) });
    await takeTurn(newSession(), "Get up", v);
    expect(vi.mocked(v.reply).mock.calls[0]?.[0].trust).toBeLessThan(newSession().trust);
  });
  it("pauses on clear words without asking the model anything", async () => {
    const v = voice();
    const r = await takeTurn(newSession(), "I'm having a panic attack", v);
    expect(r.reply).toBeNull();
    expect(r.session.paused).toBe(true);
    expect(v.read).not.toHaveBeenCalled();
  });
  it("pauses when only the model notices, and Margaret stays silent", async () => {
    const v = voice({ read: async () => ({ value: { signals: [], distress: "possible", studentName: null }, tokens }) });
    const r = await takeTurn(newSession(), "my hands won't stop, sorry, I don't know what's wrong with me", v);
    expect(r).toMatchObject({ reply: null, session: { paused: true } });
    expect(v.reply).not.toHaveBeenCalled();
  });
  // Until 24 Dec 2026 these expected a word-rule answer. Those rules miss most distress, so a lost model now pauses.
  it.each([["the reading fails", { read: down }], ["the reply fails", { reply: down }]])("pauses, scoring nothing, when %s", async (_n, over) => {
    const r = await takeTurn(newSession(), "Hello Margaret, my name is Asha", voice(over));
    expect(r).toMatchObject({ reply: null, lost: true, offline: false });
    expect(r.session.turns).toEqual([]);
    expect(r.session.trust).toBe(newSession().trust);
    expect(r.session.studentName).toBeNull();
    expect(r.session.paused).toBe(false);
  });
});

it("removes what must not be read aloud", () => expect(speakable('Margaret: *sighs* "Not today," (looks away) dear.')).toBe("Not today, dear."));

describe("the server", () => {
  const server = app(null);
  let base = "";
  beforeAll(() => new Promise<void>((done) => { server.listen(0, "127.0.0.1", () => { base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`; done(); }); }));
  afterAll(() => { server.close(); });
  const post = (value: unknown): Promise<Response> => fetch(`${base}/api/turn`, { method: "POST", headers: { "content-type": "application/json" }, body: typeof value === "string" ? value : JSON.stringify(value) });

  it("plays a turn without a key and says so", async () => {
    const r = await post({ session: newSession(), text: "Hello Margaret" });
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ offline: true, reply: expect.any(String) });
  });
  it.each([["broken JSON", "{"], ["an empty line", { session: newSession(), text: "  " }], ["a very long line", { session: newSession(), text: "a".repeat(601) }], ["an invented signal", { session: { ...newSession(), turns: [{ who: "student", text: "x", signals: ["perfect"], distressed: false }] }, text: "x" }], ["a paused session", { session: { ...newSession(), paused: true }, text: "x" }]])(
    "refuses %s", async (_n, value) => expect((await post(value)).status).toBe(400));
  it("refuses a huge body", async () => expect((await post("a".repeat(200_000))).status).toBe(413));
  it("still answers after a very long talk", async () => {
    const turns = Array.from({ length: 300 }, (_, i) => ({ who: i % 2 ? "margaret" : "student", text: "Would you like tea?", signals: [], distressed: false }));
    const r = await post({ session: { ...newSession(), turns }, text: "Would you like tea?" });
    expect(r.status).toBe(200);
    expect((await r.json()).session.turns).toHaveLength(302);
  });
  const statusFor = (host: string): Promise<number | undefined> => new Promise((done, fail) => {
    request(`${base}/api/turn`, { method: "POST", headers: { host, "content-type": "application/json" } }, (r) => { r.resume(); done(r.statusCode); }).on("error", fail).end(JSON.stringify({ session: newSession(), text: "Hello" }));
  });
  it.each(["evil.example", "evil.example:8790", "localhost.evil.example", "127.0.0.1.evil.example"])("refuses a request sent to the name %s", async (host) => expect(await statusFor(host)).toBe(403));
  it.each(["localhost:8790", "localhost", "127.0.0.1:8790", "LOCALHOST:8790"])("answers a request sent to %s", async (host) => expect(await statusFor(host)).toBe(200));
  it("does not serve files outside the site", async () => expect((await fetch(`${base}/..%2f..%2fpackage.json`)).status).toBe(404));
});
