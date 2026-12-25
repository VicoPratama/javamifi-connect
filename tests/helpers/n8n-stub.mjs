// Minimal stand-in for the two n8n webhooks. Set E2E_N8N_URL and E2E_N8N_SECRET to test a real n8n instead.
import { createServer } from "node:http";
let execution = 0;
createServer((req, res) => {
  const reply = (code, body) => { res.writeHead(code, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
  if (req.url === "/healthz") return reply(200, { status: "ok" });
  let raw = "";
  req.on("data", (c) => (raw += c)).on("end", () => {
    if (req.headers["x-javamifi-secret"] !== process.env.N8N_WEBHOOK_SECRET) return reply(403, { ok: false });
    const { order } = JSON.parse(raw);
    reply(200, { ok: true, executionId: `stub-${++execution}`, reference: order.reference });
  });
}).listen(4599, "127.0.0.1");
