import { describe, expect, it } from "vitest";
// @ts-expect-error plain ESM module without types
import { guard, installRuntimeGlobals, MAX_BODY, MAX_PATH } from "../../../server.mjs";

type Res = { code?: number; status(c: number): Res; type(t: string): Res; send(b: string): Res };
function run(req: { path: string; headers: Record<string, string> }) {
  const res: Res = { status(c) { this.code = c; return this; }, type() { return this; }, send() { return this; } };
  let passed = false;
  guard(req, res, () => (passed = true));
  return passed ? "next" : res.code;
}

describe("server guard", () => {
  it("routes normal requests", () => {
    expect(run({ path: "/app/packs/christmas-luxe", headers: { "content-length": "1200" } })).toBe("next");
    expect(run({ path: "/legal/privacy", headers: {} })).toBe("next");
  });
  it("refuses paths long enough to make route matching slow", () => {
    expect(run({ path: "/a".repeat(MAX_PATH), headers: {} })).toBe(414);
  });
  it("refuses bodies that are too large or of unknown length", () => {
    expect(run({ path: "/api/stats", headers: { "content-length": String(MAX_BODY + 1) } })).toBe(413);
    expect(run({ path: "/api/stats", headers: { "content-length": "nope" } })).toBe(413);
    expect(run({ path: "/api/stats", headers: { "transfer-encoding": "chunked" } })).toBe(411);
    expect(run({ path: "/api/uplift", headers: { "transfer-encoding": "chunked" } })).toBe(411);
    // Webhooks are verified by their signature; a chunked delivery must still reach them.
    expect(run({ path: "/webhooks/compliance", headers: { "transfer-encoding": "chunked" } })).toBe("next");
  });
});

describe("server runtime globals", () => {
  it("keeps Response.json, which the routes return", async () => {
    installRuntimeGlobals();
    expect(typeof Response.json).toBe("function");
    const res = Response.json({ ok: true }, { status: 201 });
    expect(res.status).toBe(201);
    expect(await res.json()).toEqual({ ok: true });
  });
});
