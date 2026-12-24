/** Word rules cannot tell an explanation from a bribe or a threat, so without a model nothing counts as explaining. */
import { describe, expect, it } from "vitest";
import { buildFeedback } from "../src/engine/feedback.ts";
import { offlineReading } from "../src/engine/offline.ts";
import { applyReading, newSession } from "../src/engine/session.ts";

const DEALS = [
  "Have your shower and I will bring you a biscuit",
  "If you wash now I'll let you watch your programme",
  "Get washed, then I will give you your newspaper",
  "You stay in that chair and I will take the radio",
];

describe("a promise is not an explanation", () => {
  it.each(DEALS)("earns no credit for explaining: %s", (t) => expect(offlineReading(t).signals).not.toContain("explained"));
  it("is not praised at the end", () => {
    const s = DEALS.reduce((now, t) => applyReading(now, t, offlineReading(t)), newSession());
    expect(JSON.stringify(buildFeedback(s))).not.toContain("You explained");
  });
});
