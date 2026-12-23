interface RecognitionResult { readonly isFinal: boolean; readonly 0: { readonly transcript: string } }
interface Recognition {
  lang: string; interimResults: boolean; continuous: boolean;
  onresult: ((e: { results: ArrayLike<RecognitionResult> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type Maker = new () => Recognition;
const maker = (): Maker | undefined => {
  const w = window as unknown as { SpeechRecognition?: Maker; webkitSpeechRecognition?: Maker };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
export const canListen = (): boolean => maker() !== undefined;

const PROBLEM: Record<string, string> = {
  "not-allowed": "The microphone is blocked. Allow it in the address bar, or type instead.",
  "audio-capture": "No microphone was found. You can type instead.",
  "no-speech": "I didn't hear anything. Tap the button and try again.",
  network: "Speech recognition needs the internet. You can type instead.",
};

const PAUSE_MS = 2_500;
/**
 * Listens for one line and calls `done` once: with the text, or with null and a reason (no reason when cancelled).
 * A line ends when the student says so or is quiet for a moment, so a pause for thought does not cut it in half.
 */
export function listen(delay: number, onWords: (text: string) => void, done: (text: string | null, problem: string | null) => void): { finish(): void; cancel(): void } {
  const Make = maker();
  if (!Make) { setTimeout(() => done(null, "This browser cannot listen. Use Chrome or Edge, or type instead.")); return { finish: () => undefined, cancel: () => undefined }; }
  const r = new Make();
  let text = "", problem: string | null = null, over = false, quiet: ReturnType<typeof setTimeout> | undefined;
  const end = (line: string | null, why: string | null): void => { if (over) return; over = true; clearTimeout(quiet); clearTimeout(begin); done(line, why); };
  r.lang = "en-AU";
  r.interimResults = true;
  r.continuous = true;
  r.onresult = (e) => {
    text = Array.from(e.results, (x) => x[0].transcript.trim()).join(" ").trim();
    onWords(text);
    clearTimeout(quiet);
    quiet = setTimeout(() => r.stop(), PAUSE_MS);
  };
  r.onerror = (e) => { if (e.error !== "aborted") problem = PROBLEM[e.error] ?? "Listening stopped. Tap the button and try again."; };
  r.onend = () => end(text || null, text ? null : (problem ?? PROBLEM["no-speech"] ?? null));
  const begin = setTimeout(() => r.start(), delay);
  return {
    finish: () => r.stop(),
    cancel: () => { end(null, null); r.abort(); },
  };
}

/** Best first: an Australian or British woman's voice. The names are those of Chrome, Edge, Windows and macOS. */
const WOMAN = /natasha|catherine|karen|sonia|libby|hazel|susan|female|kate|serena|zira|samantha/i;
function pickVoice(): SpeechSynthesisVoice | undefined {
  const english = speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
  const score = (v: SpeechSynthesisVoice): number => (/AU/.test(v.lang) ? 3 : /GB/.test(v.lang) ? 2 : 0) + (WOMAN.test(v.name) ? 4 : 0) + (/natural|google/i.test(v.name) ? 1 : 0);
  return english.sort((a, b) => score(b) - score(a))[0];
}

export function speak(text: string, as: "margaret" | "tool"): Promise<void> {
  return new Promise((done) => {
    if (!("speechSynthesis" in window)) return done();
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const voice = pickVoice();
    if (voice) { u.voice = voice; u.lang = voice.lang; }
    // Margaret is slower and a little lower; the tool sounds plainly different.
    if (as === "margaret") { u.rate = 0.86; u.pitch = 0.85; } else { u.rate = 1; u.pitch = 1.1; }
    // Some browsers never report the end, and the microphone must not stay locked.
    const limit = setTimeout(done, 3_000 + text.length * 110);
    u.onend = u.onerror = () => { clearTimeout(limit); done(); };
    speechSynthesis.speak(u);
  });
}
export const hush = (): void => { if ("speechSynthesis" in window) speechSynthesis.cancel(); };
