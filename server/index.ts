import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { SIGNALS } from "../src/engine/session.ts";
import { takeTurn, type Voice } from "../src/engine/turn.ts";
import { readLine, speakAsMargaret } from "./gemini.ts";

const DIST = fileURLToPath(new URL("../dist", import.meta.url));
const MAX_BODY = 100_000;
const TYPES: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };
const HEADERS = {
  "content-security-policy": "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'",
  "x-content-type-options": "nosniff", "referrer-policy": "no-referrer", "permissions-policy": "microphone=(self), camera=(), geolocation=()",
};

const count = z.number().int().min(0).max(10_000_000);
export const turnRequest = z.object({
  text: z.string().trim().min(1).max(600),
  session: z.object({
    trust: z.number().min(0).max(100), studentName: z.string().max(40).nullable(), paused: z.literal(false), agreed: z.boolean(), tokens: z.object({ input: count, output: count }),
    turns: z.array(z.object({ who: z.enum(["student", "margaret"]), text: z.string().max(800), signals: z.array(z.enum(SIGNALS)), distressed: z.boolean() })).max(400),
  }),
});

async function body(req: IncomingMessage): Promise<string> {
  let raw = "";
  req.setEncoding("utf8");
  for await (const part of req) {
    raw += part;
    if (raw.length > MAX_BODY) throw new RangeError("too large");
  }
  return raw;
}

function json(res: ServerResponse, status: number, value: unknown): void {
  res.writeHead(status, { ...HEADERS, "content-type": "application/json", "cache-control": "no-store",
    // The rest of a refused message is never read, so nothing else may follow on that connection.
    ...(status === 413 || status === 403 ? { connection: "close" } : {}) }).end(JSON.stringify(value));
}

export function app(voice: Voice | null) {
  return createServer((req, res) => {
    void (async () => {
      // Another site can point its own name at this computer. It must not get to use the key.
      if (!/^(?:localhost|127\.0\.0\.1)(?::\d+)?$/i.test(req.headers.host ?? "")) return json(res, 403, { error: "Open this page at localhost." });
      const path = new URL(req.url ?? "/", "http://localhost").pathname;
      // So the page can say before the first line that there is no model.
      if (path === "/api/mode") return json(res, 200, { model: voice !== null });
      if (path === "/api/turn") {
        if (req.method !== "POST" || !req.headers["content-type"]?.startsWith("application/json")) return json(res, 405, { error: "Send JSON with POST." });
        let parsed;
        try { parsed = turnRequest.safeParse(JSON.parse(await body(req))); } catch (e) { return json(res, e instanceof RangeError ? 413 : 400, { error: "This message could not be read." }); }
        if (!parsed.success) return json(res, 400, { error: "This message could not be read." });
        return json(res, 200, await takeTurn(parsed.data.session, parsed.data.text, voice));
      }
      const file = resolve(DIST, `.${path === "/" ? "/index.html" : path}`);
      if (!file.startsWith(DIST + sep) || !(await stat(file).catch(() => null))?.isFile()) return json(res, 404, { error: "Not found." });
      res.writeHead(200, { ...HEADERS, "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
      createReadStream(file).pipe(res);
    })().catch((e: unknown) => {
      console.error("request failed:", e instanceof Error ? e.message : "unknown");
      if (!res.headersSent) json(res, 500, { error: "Something went wrong." });
    });
  });
}

export function geminiVoice(key: string): Voice {
  const logged = async <T>(what: string, job: Promise<T>): Promise<T> => job.catch((e: unknown) => {
    // Never the student's words: only what failed and why.
    console.error(`${what}: ${e instanceof z.ZodError ? "unusable answer" : e instanceof Error ? e.message.slice(0, 80) : "failed"}`);
    throw e;
  });
  return { read: (s, text) => logged("reading", readLine(key, s, text)), reply: (s) => logged("reply", speakAsMargaret(key, s)) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const key = process.env.GEMINI_API_KEY;
  const port = Number(process.env.PORT ?? 8790);
  // Only this computer can reach it: there is no login, and every turn uses the key.
  app(key ? geminiVoice(key) : null).listen(port, "127.0.0.1", () => console.log(`Margaret is ready at http://localhost:${port}${key ? "" : " (no GEMINI_API_KEY, so she uses her built-in lines)"}`));
}
