import { connection } from "next/server";
import { demo } from "@/lib/demo";

// Every browser call goes through here to the backend (the browser can't reach 127.0.0.1:8700).
// A bare "host:port" (how a Render Blueprint names a service on its private network) means plain http inside it.
const RAW = process.env.WISPRCARE_BACKEND ?? "http://127.0.0.1:8700";
const BASE = /^https?:\/\//.test(RAW) ? RAW : `http://${RAW}`;

async function forward(req: Request, ctx: RouteContext<"/api/[...path]">) {
  await connection();
  const { path } = await ctx.params;
  if (path[0] !== "v1") return Response.json({ error: "not found" }, { status: 404 });
  if (process.env.WISPRCARE_DEMO === "1") return demo(req, path); // no backend: the recorded demo family
  const target = `${BASE}/${path.map(encodeURIComponent).join("/")}${new URL(req.url).search}`;
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : await req.text();
  try {
    const r = await fetch(target, { method: req.method, body, headers: { "content-type": "application/json" }, cache: "no-store" });
    return new Response(r.body, { status: r.status, headers: { "content-type": r.headers.get("content-type") ?? "application/json" } });
  } catch {
    return Response.json({ error: "backend unreachable" }, { status: 502 });
  }
}

export { forward as GET, forward as POST, forward as PATCH, forward as DELETE };
