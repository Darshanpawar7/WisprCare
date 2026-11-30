// Demo mode (WISPRCARE_DEMO=1): the web app answers its own API calls with a recorded, made-up family, for hosting
// without a backend (the free live demo). The answers were recorded from the real backend (lib/demo-data.json);
// their dates move to today so the day always looks current. Nothing is saved: changes are accepted and forgotten.
import data from "./demo-data.json";

type Json = unknown;
const RECORDED = data as { capturedAt: number; responses: Record<string, Json> };
const DAY = 86400;
const WINDOW = 60 * DAY; // numbers this close to the recording time are timestamps

/** The recorded answer's key: the path, and its query without timestamps (they change every visit). */
export function keyOf(url: URL) {
  const q = [...url.searchParams].filter(([, v]) => !/^\d{9,}(\.\d+)?$/.test(v)).sort().map(([k, v]) => `${k}=${v}`).join("&");
  return url.pathname.replace(/^\/api/, "") + (q ? `?${q}` : "");
}

/** Whole days since the recording, so 8:30 AM stays 8:30 AM, today. */
const shift = () => Math.max(0, Math.floor((Date.now() / 1000 + 19800) / DAY) - Math.floor((RECORDED.capturedAt + 19800) / DAY)) * DAY;

function moved(x: Json, by: number): Json {
  if (typeof x === "number") return Math.abs(x - RECORDED.capturedAt) < WINDOW ? x + by : x;
  if (Array.isArray(x)) return x.map((v) => moved(v, by));
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, moved(v, by)]));
  return x;
}

const tasks = new Map<string, Record<string, Json>>();
const NAMES: Record<string, string> = { amma: "Amma", appa: "Appa" };
const PLAN: Record<string, (n: string) => string> = {
  ride: (n) => `WisprCare would open Uber Auto to Shiva Temple, MG Road, Bengaluru on ${n}'s phone, tell them the fare, and book only after their yes.`,
  youtube: (n) => `WisprCare would play a bhajan on YouTube on ${n}'s phone.`,
  medicine: (n) => `WisprCare would remind ${n} on their phone and log the answer.`,
  groceries: (n) => `WisprCare would put the order together on ${n}'s phone and wait for their yes before paying.`,
};

export async function demo(req: Request, path: string[]): Promise<Response> {
  const url = new URL(req.url);
  const p = "/" + path.join("/");
  if (req.method === "GET") {
    const t = p.match(/^\/v1\/tasks\/([^/]+)$/);
    if (t && tasks.has(t[1])) return Response.json(tasks.get(t[1]));
    const key = keyOf(url);
    const hit = RECORDED.responses[key] ?? RECORDED.responses[key.split("?")[0]];
    if (hit !== undefined) return Response.json(moved(hit, shift()));
    return Response.json({ detail: "not in the demo" }, { status: 404 });
  }
  if (req.method !== "POST") return Response.json({}, { status: 200 }); // edits: accepted, not kept
  const body = (await req.json().catch(() => ({}))) as Record<string, string>;
  const user = p.match(/\/users\/([^/]+)\//)?.[1] ?? "amma";
  const name = NAMES[user] ?? user;
  if (p.endsWith("/ask")) {
    return Response.json({ answer: `This is the live demo with a made-up family, so WisprCare can't look anything up here. Run the full app with docker compose up to ask about ${name}'s day.`, trace_id: null, sources: [] });
  }
  if (p.endsWith("/tasks")) {
    const id = `t-demo${tasks.size + 1}`;
    const now = Date.now() / 1000;
    const plan = (PLAN[body.expert] ?? ((n: string) => `WisprCare would do this on ${n}'s phone after their yes.`))(name);
    const task = {
      id, user, expert: body.expert, request: body.request, asker: body.asker ?? "ravi", state: "offline",
      steps: [{ ts: now, text: `${name}'s phone isn't connected in this demo, so nothing was done.` }, { ts: now, text: `Simulated: ${plan}` }],
      approval: null, result: null, error: null, created: now, updated: now,
    };
    tasks.set(id, task);
    return Response.json({ task: id, ...task }, { status: 202 });
  }
  if (p.startsWith("/v1/experts/") && p.endsWith("/ask")) return Response.json({ answer: "In the live demo the experts don't run. Run the full app with docker compose up to try them.", citations: [] });
  if (p.startsWith("/v1/shield/")) return Response.json({ detail: "key not set" }, { status: 503 });
  return Response.json({ id: Date.now() }, { status: 201 }); // e.g. a scam alert: accepted, not kept
}
