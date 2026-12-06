import { expect, test, type Page } from "@playwright/test";
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { createPack, type A11ySettings, type Pack } from "../../packages/core/src/index";
import { alphaUnderText } from "./text-alpha";

interface Geometry {
  header: { h: number } | null;
  hero: { h: number } | null;
  w: number;
}

/**
 * The admin placement editor renders a sanitized storefront snapshot in a
 * sandboxed srcDoc iframe (opaque origin, scripts only) and drives the runtime
 * via postMessage. This mirrors app/components/PlacementEditor.tsx.
 * Resolves with the first geometry report and the iframe's frame.
 */
async function renderInEditor(page: Page, baseURL: string | undefined, pack: Pack, a11y: A11ySettings) {
  const theme = readFileSync("tests/fixtures/themes/dawn-index.html", "utf8").replace("<!--GLINTFOX-->", "");
  const snapshot = theme.replace("<head>", `<head><base href="${baseURL}/"><script src="${baseURL}/glintfox/glintfox-preview.js" defer></script>`);
  await page.setContent(`<!doctype html><body style="margin:0"><iframe id="f" sandbox="allow-scripts" style="width:1280px;height:800px;border:0"></iframe></body>`);
  const geo = await page.evaluate(
    ({ html, pack, a11y }) =>
      new Promise<Geometry>((resolve) => {
        const f = document.getElementById("f") as HTMLIFrameElement;
        addEventListener("message", (e) => {
          if (e.data?.type === "glintfox:ready") f.contentWindow!.postMessage({ type: "glintfox:render", pack, a11y, poweredBy: false, textures: {} }, "*");
          if (e.data?.type === "glintfox:geometry") resolve(e.data);
        });
        f.srcdoc = html;
      }),
    { html: snapshot, pack, a11y },
  );
  const frame = (await (await page.$("#f"))!.contentFrame())!;
  return { geo, frame };
}

test("placement preview renders a pack in a sandboxed snapshot and reports geometry", async ({ page, baseURL }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const { geo } = await renderInEditor(page, baseURL, createPack("halloween", "retro"), { pauseControl: true, textSafe: true, motion: "respect" });
  expect(geo.w).toBe(1280);
  expect(geo.header?.h).toBeGreaterThan(40);
  expect(geo.hero?.h).toBeGreaterThan(150);
  const frame = page.frameLocator("#f");
  await expect(frame.locator(".gf-fx canvas")).toHaveCount(1);
  await expect(frame.locator(".gf-hd svg")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("placement preview keeps text clear while the snapshot scrolls", async ({ page, baseURL }) => {
  // Merchants scroll the snapshot to place decor: text-safe mode must hold there as on the storefront.
  const pack = createPack("christmas", "flat");
  for (const e of Object.values(pack.elements) as { on: boolean }[]) e.on = false;
  pack.elements.particles.on = true;
  const { frame } = await renderInEditor(page, baseURL, pack, { pauseControl: true, textSafe: true, motion: "respect" });
  await frame.waitForSelector(".gf-fx canvas", { state: "attached" });
  const worst = await alphaUnderText(frame, 23);
  expect(worst.alpha, `particles over ${worst.el} in frame ${worst.frame}`).toBeLessThan(3);
});

test("contained preview keeps text clear when it is not at the viewport's corner", async ({ page }) => {
  // Contained scenes (the admin's pack previews) draw on a canvas inside their container,
  // while text boxes are measured in viewport coordinates: they must meet on the canvas.
  // Bundle the runtime as the admin app does and render the Dawn fixture inside an offset container.
  const { outputFiles } = await build({
    stdin: { contents: `export { Scene } from "./src/index"; export { KITS } from "./src/styles";`, resolveDir: "packages/runtime", loader: "ts" },
    bundle: true,
    write: false,
    format: "iife",
    globalName: "GF",
    alias: { "@glintfox/core": `${process.cwd()}/packages/core/src/index.ts` },
    logLevel: "silent",
  });
  await page.goto("/dawn-index.html");
  await page.addScriptTag({ content: outputFiles[0].text });
  const pack = createPack("christmas", "flat");
  for (const e of Object.values(pack.elements) as { on: boolean }[]) e.on = false;
  pack.elements.particles.on = true;
  await page.evaluate((pack) => {
    const root = document.createElement("div");
    root.style.cssText = "position:relative;overflow:hidden;margin:140px 0 0 170px;width:900px;height:560px;border:1px solid #ddd";
    root.append(...document.body.childNodes);
    // Room to scroll the page, which moves the container under the viewport.
    document.body.append(root, Object.assign(document.createElement("div"), { style: "height:1200px" }));
    const { Scene, KITS } = (window as unknown as { GF: { Scene: new (o: unknown) => { mount(): void }; KITS: Record<string, unknown> } }).GF;
    new Scene({ pack, kit: KITS[pack.style], a11y: { pauseControl: false, textSafe: true, motion: "respect" }, perf: "auto", poweredBy: false, root, contained: true, tier: "mid", storage: null }).mount();
  }, pack);
  const still = await alphaUnderText(page);
  expect(still.alpha, `particles over ${still.el}`).toBeLessThan(3);
  const scrolling = await alphaUnderText(page, 9);
  expect(scrolling.alpha, `particles over ${scrolling.el} in frame ${scrolling.frame}`).toBeLessThan(3);
});
