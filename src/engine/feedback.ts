import { closingState, isHarm, type Closing, type Session, type Signal } from "./session.ts";

export interface AreaFeedback { area: "Communication" | "Consent" | "Dignity"; wentWell: string | null; tryNext: string; quotes: string[] }
export interface Feedback { outcome: string; areas: AreaFeedback[] }

const PRAISE: Partial<Record<Signal, string>> = {
  acknowledged_feelings: "You noticed how Margaret felt and put it into words.",
  introduced: "You told her who you are, which matters for someone who may not remember you.",
  explained: "You explained what would happen in plain words.",
  apologised: "You said sorry for your part, which is where trust starts again.",
  accepted_refusal: "You accepted her no.",
  offered_choice: "You gave her a real choice, so she kept some control.",
  asked_permission: "You asked before doing.",
  protected_privacy: "You thought about her privacy and told her how you would protect it.",
};
const ADVICE: Partial<Record<Signal, string>> = {
  rushed: "Leave your time pressure outside the room. Try: \"There's no hurry. Shall we sit for a minute first?\"",
  misled: "Stay truthful, even when a small untruth seems easier. Try: \"I'm not sure, but I can find out for you.\"",
  ignored_refusal: "When she says no, stop. A no is an answer, not an obstacle. Try: \"That's all right. May I ask again after lunch?\"",
  threatened: "Agreement under pressure is not consent. Take the consequence out and offer a choice instead.",
  commanded: "Turn the instruction into a question she can say no to. Try: \"Would you like a shower now, or later today?\"",
  touched_without_asking: "Ask before you touch her or her things. Try: \"May I help you with your cardigan?\"",
  talked_down: "Speak to her as an adult. Use her name, not pet names, and leave out \"good girl\".",
};
/** In each list the most important move comes first. */
const AREAS: { area: AreaFeedback["area"]; good: Signal[]; harm: Signal[]; missing: [Signal, string][]; keep: string }[] = [
  {
    area: "Communication", good: ["acknowledged_feelings", "apologised", "explained", "introduced"], harm: ["rushed", "misled"],
    missing: [["acknowledged_feelings", "Name the feeling before the task. Try: \"It sounds as if the bathroom feels cold and unsafe.\""], ["introduced", "Say who you are, and be ready to say it again."], ["explained", "Say what will happen, one step at a time."]],
    keep: "Keep your sentences short and give her time to answer.",
  },
  {
    area: "Consent", good: ["accepted_refusal", "asked_permission", "offered_choice"], harm: ["ignored_refusal", "threatened", "commanded"],
    missing: [["asked_permission", "Ask her directly, and wait for the answer. Try: \"Is it all right with you if we start?\""], ["offered_choice", "Offer two real options, for example a shower or a warm wash at the basin."]],
    keep: "Consent can change. Check again before each step, not only at the start.",
  },
  {
    area: "Dignity", good: ["protected_privacy"], harm: ["touched_without_asking", "talked_down"],
    missing: [["protected_privacy", "Tell her how you will keep her covered and warm. Try: \"I'll keep the towel around you and the door closed.\""]],
    keep: "Let her do whatever she can do herself, such as holding the flannel.",
  },
];
/** Every sentence the feedback tells a student to try. The tests check that Margaret's own rules welcome them. */
export const ADVICE_LINES = [...Object.values(ADVICE), ...AREAS.flatMap((a) => a.missing.map(([, text]) => text))].flatMap((text) => [...text.matchAll(/Try: "([^"]+)"/g)].map((m) => m[1] ?? ""));
const OUTCOME: Record<Closing, string> = {
  nothing_said: "Nothing was said yet, so there is nothing to give feedback on.",
  agreed: "Margaret felt safe enough to say yes. In real care, keep checking that the yes still stands.",
  respected_no: "Margaret did not have a shower, and you respected that. This is a good ending: her trust is still there for the next try.",
  stopped_late: "Margaret did not have a shower. You were right to stop in the end, but she still feels pushed. Next time, begin by saying sorry.",
  not_agreed: "Margaret did not agree this time. That happens in real care too. The notes below show what may help next time.",
};

export function buildFeedback(s: Session): Feedback {
  const lines = s.turns.filter((t) => t.who === "student" && !t.distressed);
  const said = (signal: Signal): string | undefined => lines.findLast((t) => t.signals.includes(signal))?.text;
  // A kind word in the same line as force is not praised.
  const saidWell = (signal: Signal): string | undefined => lines.findLast((t) => t.signals.includes(signal) && !t.signals.some(isHarm))?.text;
  return {
    outcome: OUTCOME[closingState(s)],
    areas: AREAS.map(({ area, good, harm, missing, keep }) => {
      const strength = good.find(saidWell);
      const problems = harm.filter(said);
      const gap = missing.find(([signal]) => !saidWell(signal));
      const quotes = [strength && saidWell(strength), ...problems.map(said)].filter((q): q is string => Boolean(q));
      return { area, wentWell: strength ? (PRAISE[strength] ?? null) : null, tryNext: problems.map((p) => ADVICE[p]).join(" ") || (gap?.[1] ?? keep), quotes: [...new Set(quotes)] };
    }),
  };
}
