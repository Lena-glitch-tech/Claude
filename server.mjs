/**
 * Production server: remix-serve's setup, plus two fixes.
 *
 * - Overlong paths get 414 before routing. Route matching in Remix 2 (React Router 6)
 *   is quadratic in the number of path segments (fixed only in React Router 7):
 *   one 12 KB path took about 2 s of CPU.
 * - Request bodies are capped at 2 MB (the public beacons must declare their length). Remix reads a body in full
 *   when a route asks for it, and nothing here needs more: uploads go straight to Shopify.
 * - Only Vite's fingerprinted files (/assets) are cached for a year. remix-serve sends
 *   every public file as immutable for a year, so a changed icon or landing script
 *   would not reach returning visitors.
 */
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createRequestHandler } from "@remix-run/express";
import { installGlobals } from "@remix-run/node";
import compression from "compression";
import express from "express";
import morgan from "morgan";

/** Longest path served. Glintfox's longest real path is under 80 characters. */
export const MAX_PATH = 512;
/** Largest request body: admin forms with a full config, webhooks, storefront beacons. */
export const MAX_BODY = 2 * 1024 * 1024;

/** Public endpoints that storefronts call without authentication. */
const BEACONS = /^\/api\/(stats|uplift)\/?$/;

/** 414/413/411 for requests that are too big to route or read, before Remix sees them. */
export function guard(req, res, next) {
  if (req.path.length > MAX_PATH) return res.status(414).type("text/plain").send("URI too long");
  const len = req.headers["content-length"];
  if (len !== undefined && !(Number(len) <= MAX_BODY)) return res.status(413).type("text/plain").send("Payload too large");
  // The public storefront beacons always come from browsers, which declare the length of a
  // string body; elsewhere (webhooks) a chunked body is allowed and checked by its signature.
  if (len === undefined && req.headers["transfer-encoding"] && BEACONS.test(req.path)) return res.status(411).type("text/plain").send("Length required");
  next();
}

/**
 * Node's own fetch, Request and Response, as the dev server (vite.config.ts) uses. Without
 * nativeFetch, installGlobals swaps in an older polyfill whose Response has no static
 * Response.json, and every route that returns Response.json fails with a 500.
 */
export function installRuntimeGlobals() {
  installGlobals({ nativeFetch: true });
}

export function createApp(build) {
  const app = express();
  app.disable("x-powered-by");
  app.use(guard);
  app.use(compression());
  app.use("/assets", express.static("build/client/assets", { immutable: true, maxAge: "1y" }));
  app.use(express.static("build/client", { maxAge: "1h" }));
  app.use(morgan("tiny"));
  app.all("*", createRequestHandler({ build, mode: process.env.NODE_ENV }));
  return app;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const build = await import(pathToFileURL(path.resolve("build/server/index.js")).href);
  installRuntimeGlobals();
  const port = Number(process.env.PORT) || 3000;
  const server = createApp(build).listen(port, () => console.log(`[glintfox] listening on :${port}`));
  for (const signal of ["SIGTERM", "SIGINT"]) process.once(signal, () => server.close(() => process.exit(0)));
}
