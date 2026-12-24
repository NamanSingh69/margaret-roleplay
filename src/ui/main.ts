import { MODEL, sessionCostUsd } from "../engine/cost.ts";
import { distressInWords, TRAINER_MESSAGE, URGENT_MESSAGE } from "../engine/distress.ts";
import { buildFeedback } from "../engine/feedback.ts";
import { applyReading, isHarm, moodOf, newSession, type Session } from "../engine/session.ts";
import { takeTurn, type TurnResult } from "../engine/turn.ts";
import { canListen, hush, listen, speak } from "./speech.ts";

type Screen = "start" | "talk" | "paused" | "feedback";
type Busy = "idle" | "listening" | "thinking" | "speaking";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("no #app");
const app = root;

let screen: Screen = "start", busy: Busy = "idle", session: Session = newSession();
let heard = "", problem = "", anyOffline = false, showNotes = false, typing = !canListen();
/** No model at all, so the word rules run the talk. Until the server has said so, a real session is assumed. */
let demo = false;
/** A line kept while the connection to the model is lost. Nothing else can be said until it is sent. */
let unsent = "";
const LOST = "The connection to the model is lost, so the practice is paused. Your line is kept: Margaret has not heard it and it is not marked. If this is hard for you, press \"I need a break\".";
const DEMO = "There is no model here, so this is a demo with simpler built-in lines. They miss a lot, including much distress. Only for looking around, not for students.";
let ear: ReturnType<typeof listen> | null = null;
/** The student stopped the role play, by the button or by what they said. */
let stopped = false;
const LONGEST = 600;
let shortened = false;
/** Raised whenever the conversation is left, so an answer still on its way is dropped. */
let visit = 0;

type Child = Node | string | null | false;
function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> & { aria?: Record<string, string> } = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const { aria, ...rest } = props;
  const node = Object.assign(document.createElement(tag), rest);
  for (const [k, v] of Object.entries(aria ?? {})) node.setAttribute(k === "role" ? "role" : `aria-${k}`, v);
  node.append(...children.filter((c): c is Node | string => Boolean(c)));
  return node;
}
/** `id` lets the keyboard focus find the same button again after the screen is redrawn. */
const button = (text: string, onclick: () => void, className = "", id = "", busyNow = false): HTMLButtonElement =>
  el("button", { type: "button", textContent: text, onclick, className, id, aria: { disabled: String(busyNow) } });

const live = document.querySelector<HTMLElement>("#live");
/** For screen readers. Said outside #app, because only an element that stays in place is announced. Never while listening: the microphone would hear it. */
const announce = (text: string): void => { if (live) live.textContent = text; };

function go(to: Screen): void {
  visit++;
  ear?.cancel(); ear = null;
  hush();
  screen = to; busy = "idle"; heard = ""; problem = "";
  render();
  app.querySelector<HTMLElement>("h1")?.focus();
  window.scrollTo(0, 0);
}

async function takeBreak(): Promise<void> {
  stopped = true;
  session = { ...session, paused: true };
  go("paused");
  await speak(TRAINER_MESSAGE, "tool");
}

async function send(text: string): Promise<void> {
  const line = text.trim().slice(0, LONGEST);
  if (!line || busy === "thinking") return;
  // On everything that was said, before it is shortened and before it leaves this page.
  if (distressInWords(text)) {
    unsent = "";
    session = applyReading(session, line, { signals: [], distress: "clear", studentName: null });
    await takeBreak();
    return;
  }
  shortened = text.trim().length > LONGEST;
  const mine = visit;
  busy = "thinking"; heard = line; problem = "";
  render();
  announce("Margaret is thinking");
  let result: TurnResult | null;
  try {
    const res = await fetch("/api/turn", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ session, text: line }), signal: AbortSignal.timeout(40_000) });
    if (!res.ok) throw new Error(String(res.status));
    result = (await res.json()) as TurnResult;
  } catch {
    // Only the demo may go on by itself. In a real session the word rules never stand in for the model.
    result = demo ? await takeTurn(session, line, null) : null;
  }
  if (mine !== visit) return;
  heard = "";
  if (!result || result.lost) {
    if (result) session = result.session;
    unsent = line; busy = "idle";
    render();
    announce(LOST);
    app.querySelector<HTMLElement>("#retry")?.focus();
    return;
  }
  const wasHeld = unsent !== "";
  unsent = ""; session = result.session; demo = result.offline; anyOffline ||= demo;
  if (session.paused || result.reply === null) {
    await takeBreak();
    return;
  }
  busy = "speaking";
  render();
  // "Try again" is gone now, so the keyboard goes back to where the next line is said.
  if (wasHeld) app.querySelector<HTMLElement>("#mic, #line")?.focus({ preventScroll: true });
  if (!("speechSynthesis" in window)) announce(`Margaret: ${result.reply}`);
  await speak(result.reply, "margaret");
  if (mine !== visit || busy !== "speaking") return;
  busy = "idle";
  render();
  announce("Your turn");
}

function talk(): void {
  if (busy === "listening") { ear?.finish(); return; }
  if (busy === "thinking") return;
  const tail = busy === "speaking" ? 300 : 0;
  hush();
  announce("");
  const mine = visit;
  busy = "listening"; heard = ""; problem = "";
  render();
  const own = listen(
    // Let the last of Margaret's voice fade, or the microphone hears her.
    tail,
    (words) => { heard = words; const box = app.querySelector("#heard"); if (box) box.textContent = words; },
    (text, why) => {
      if (ear === own) ear = null;
      if (mine !== visit) return;
      busy = "idle";
      if (text) { void send(text); return; }
      problem = why ?? "";
      render();
      announce(problem);
    },
  );
  ear = own;
}

const start = (): Node => el("section", { className: "card" },
  el("p", { className: "eyebrow", textContent: "Aged care practice" }),
  el("h1", { tabIndex: -1, textContent: "Talk with Margaret" }),
  el("p", { textContent: "Margaret is 82. Her memory slips a little, and this morning she does not want a shower. Talk with her as you would on placement. How you speak changes how she answers." }),
  el("ul", {},
    el("li", { textContent: "She may still say no at the end. Respecting that is a good result." }),
    el("li", { textContent: "Margaret is not real. Do not use the name or story of anyone you care for." }),
    el("li", { textContent: "If this gets hard for you, say or press \"I need a break\". The role play stops at once." })),
  demo && el("p", { className: "note", textContent: DEMO }),
  button("Start talking", () => { session = newSession(); unsent = ""; anyOffline = stopped = shortened = false; go("talk"); }, "primary"),
  el("p", { className: "small", textContent: `Your browser turns your speech into text, and may use its maker's online service for that.${demo ? "" : ` The text goes to Google's ${MODEL} to answer.`} This app stores no recording and no transcript.` }),
  !canListen() && el("p", { className: "note", textContent: "This browser cannot listen. You can type instead, or open this page in Chrome or Edge." }));

function transcript(): Node {
  const list = el("ol", { className: "talk", aria: { label: "Conversation" } });
  for (const t of session.turns) {
    if (t.distressed) continue;
    list.append(el("li", { className: t.who },
      el("span", { className: "who", textContent: t.who === "student" ? "You" : "Margaret" }),
      el("p", { textContent: t.text }),
      showNotes && t.who === "student" && el("p", { className: "tags" }, ...(t.signals.length ? t.signals.map((s) => el("span", { className: isHarm(s) ? "tag harm" : "tag good", textContent: `${isHarm(s) ? "−" : "+"} ${s.replaceAll("_", " ")}` })) : [el("span", { className: "tag", textContent: "nothing noted" })]))));
  }
  if (busy === "thinking" || unsent) list.append(el("li", { className: "student" }, el("span", { className: "who", textContent: "You" }), el("p", { textContent: unsent || heard })));
  return list;
}

const STATUS: Record<Busy, string> = { idle: "Your turn", listening: "Listening. Tap again when you have finished.", thinking: "Margaret is thinking", speaking: "Margaret is speaking" };

function conversation(): Node {
  const box = el("input", { type: "text", id: "line", maxLength: LONGEST, autocomplete: "off", placeholder: "Type what you would say" });
  const form = el("form", { className: "type", onsubmit: (e) => {
    e.preventDefault();
    if (busy === "thinking" || !box.value.trim()) return;
    const typed = box.value;
    box.value = "";
    // Typing wins over an open microphone.
    ear?.cancel(); ear = null;
    hush();
    void send(typed);
  } },
    el("label", { htmlFor: "line", textContent: "Say it in writing" }), box, el("button", { type: "submit", textContent: "Send", id: "send", aria: { disabled: String(busy === "thinking") } }));
  return el("section", { className: "room" },
    el("header", {}, el("h1", { tabIndex: -1, textContent: "Margaret, room 12" }), el("div", { className: "row" }, button("I need a break", () => void takeBreak(), "", "break"), button("Finish", () => go("feedback"), "", "finish"))),
    session.turns.length === 0 && busy !== "thinking" && !unsent && el("p", { className: "scene", textContent: "She is in her armchair by the window, in her dressing gown, with the radio on low. She looks up when you knock." }),
    transcript(),
    shortened && el("p", { className: "note", textContent: "That was a lot at once. Margaret heard only the first part. Try shorter sentences." }),
    demo && el("p", { className: "note", textContent: DEMO }),
    showNotes && el("p", { className: "mood", textContent: `Trainer view: Margaret is ${moodOf(session)}, trust ${session.trust} of 100` }),
    el("footer", {},
      unsent && busy !== "thinking"
        ? el("p", { className: "note", textContent: LOST })
        : el("p", { className: "status", id: "heard", textContent: problem || (busy === "listening" && heard) || STATUS[busy] }),
      unsent ? button("Try again", () => void send(unsent), "primary", "retry", busy === "thinking") : null,
      !unsent && canListen() && button(busy === "listening" ? "I've finished" : busy === "speaking" ? "Interrupt and talk" : "Tap to talk", talk, `mic ${busy}`, "mic", busy === "thinking"),
      !unsent && typing ? form : null,
      el("div", { className: "row quiet" },
        !unsent && canListen() && button(typing ? "Hide the text box" : "Type instead", () => { typing = !typing; render(); }, "link", "typing"),
        button(showNotes ? "Hide trainer view" : "Show trainer view", () => { showNotes = !showNotes; render(); }, "link", "notes"))));
}

const paused = (): Node => el("section", { className: "card pause", aria: { role: "alert" } },
  el("p", { className: "eyebrow", textContent: "Role play stopped" }),
  el("h1", { tabIndex: -1, textContent: "Let's stop here for now" }),
  el("p", { textContent: TRAINER_MESSAGE }),
  el("p", { className: "note", textContent: URGENT_MESSAGE }),
  button("End here", () => go("feedback"), "primary"),
  button("I'm all right, go back to Margaret", () => { session = { ...session, paused: false }; go("talk"); }),
  el("p", { className: "small", textContent: "What you said just now is not marked, not quoted in the feedback and not saved." }));

function feedback(): Node {
  const f = buildFeedback(session);
  const paid = session.tokens.input + session.tokens.output > 0;
  return el("section", { className: "card" },
    el("p", { className: "eyebrow", textContent: "After the visit" }),
    el("h1", { tabIndex: -1, textContent: "Your feedback" }),
    el("p", { textContent: f.outcome }),
    ...(session.turns.some((t) => t.who === "student" && !t.distressed) ? f.areas.map((a) => el("article", {},
      el("h2", { textContent: a.area }),
      a.wentWell && el("p", {}, el("strong", { textContent: "Went well: " }), a.wentWell),
      el("p", {}, el("strong", { textContent: "Try next: " }), a.tryNext),
      ...a.quotes.map((q) => el("blockquote", { textContent: `You said: “${q}”` })))) : []),
    stopped && el("p", { className: "note", textContent: "You stopped the role play. If it was hard for you, please still talk to your trainer today." }),
    anyOffline && el("p", { className: "note", textContent: "This talk was read by simple word rules, with no model. They miss a lot. Only for looking around, not for students." }),
    button("Practise again", () => go("start"), "primary"),
    el("p", { className: "small", textContent: `This is practice feedback from fixed rules, not an assessment. Your trainer's view comes first.${paid ? ` This talk used ${(session.tokens.input + session.tokens.output).toLocaleString("en")} tokens, about $${sessionCostUsd(session.tokens).toFixed(4)} at the paid price.` : ""}` }));
}

function render(): void {
  const old = app.querySelector<HTMLInputElement>("#line");
  const draft = old?.value ?? "", focused = document.activeElement?.id;
  app.replaceChildren({ start, talk: conversation, paused, feedback }[screen]());
  const box = app.querySelector<HTMLInputElement>("#line");
  if (box) box.value = draft;
  if (focused) document.getElementById(focused)?.focus({ preventScroll: true });
  if (screen === "talk" && (session.turns.length > 0 || unsent)) window.scrollTo(0, document.documentElement.scrollHeight); // the bar is sticky, so scrolling to it does nothing
}

if ("speechSynthesis" in window) speechSynthesis.getVoices();
render();
// Asked at once, so the start page can say when there is no model. No answer leaves it as a real session.
void fetch("/api/mode").then(async (res) => {
  demo = ((await res.json()) as { model?: boolean }).model === false;
  if (demo) render();
}).catch(() => undefined);
