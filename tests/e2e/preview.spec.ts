import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createPack } from "../../packages/core/src/index";

/**
 * The admin placement editor renders a sanitized storefront snapshot in a
 * sandboxed srcDoc iframe (opaque origin, scripts only) and drives the runtime
 * via postMessage. This mirrors app/components/PlacementEditor.tsx.
 */
test("placement preview renders a pack in a sandboxed snapshot and reports geometry", async ({ page, baseURL }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const theme = readFileSync("tests/fixtures/themes/dawn-index.html", "utf8").replace("<!--GLINTFOX-->", "");
  const snapshot = theme.replace("<head>", `<head><base href="${baseURL}/"><script src="${baseURL}/glintfox/glintfox-preview.js" defer></script>`);
  await page.setContent(`<!doctype html><body style="margin:0"><iframe id="f" sandbox="allow-scripts" style="width:1280px;height:800px;border:0"></iframe></body>`);
  const pack = createPack("halloween", "retro");
  await page.evaluate(
    ({ html, pack }) =>
      new Promise<void>((resolve) => {
        const f = document.getElementById("f") as HTMLIFrameElement;
        (window as unknown as { geo: unknown[] }).geo = [];
        addEventListener("message", (e) => {
          if (e.data?.type === "glintfox:ready") f.contentWindow!.postMessage({ type: "glintfox:render", pack, a11y: { pauseControl: true, textSafe: true, motion: "respect" }, poweredBy: false, textures: {} }, "*");
          if (e.data?.type === "glintfox:geometry") {
            (window as unknown as { geo: unknown[] }).geo.push(e.data);
            resolve();
          }
        });
        f.srcdoc = html;
      }),
    { html: snapshot, pack },
  );
  const geo = await page.evaluate(() => (window as unknown as { geo: { header: { h: number } | null; hero: { h: number } | null; w: number }[] }).geo[0]);
  expect(geo.w).toBe(1280);
  expect(geo.header?.h).toBeGreaterThan(40);
  expect(geo.hero?.h).toBeGreaterThan(150);
  const frame = page.frameLocator("#f");
  await expect(frame.locator(".gf-fx canvas")).toHaveCount(1);
  await expect(frame.locator(".gf-hd svg")).toHaveCount(1);
  expect(errors).toEqual([]);
});
