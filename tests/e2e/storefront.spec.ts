import { expect, test, type Page } from "@playwright/test";
import { alphaUnderText } from "./text-alpha";

const THEMES = ["dawn-index", "dawn-product", "classic-index", "overlay-index", "minimal-index", "horizon-index"];
const ALL = "particles,header,corners,hero,ribbon,badges";

declare global {
  interface Window {
    __cls: number;
    Glintfox: { scene: { field?: { running: boolean; count: number }; staticMode: boolean; refresh(): void } | null };
  }
}

async function open(page: Page, path: string, errors: string[] = []) {
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) window.__cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto(path);
  await page.waitForSelector(".gf-fx", { state: "attached" });
  await page.waitForTimeout(600);
}

/** True when the element under the centre of `selector` is that element (or inside it). */
async function clickable(page: Page, selector: string) {
  return page.evaluate((sel) => {
    const nodes = [...document.querySelectorAll<HTMLElement>(sel)].filter((n) => n.getBoundingClientRect().width > 0 && getComputedStyle(n).visibility !== "hidden");
    return nodes.map((n) => {
      const r = n.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return true;
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !!hit && (n === hit || n.contains(hit));
    });
  }, selector);
}

for (const theme of THEMES) {
  test.describe(theme, () => {
    test("decorates without errors, layout shift or blocking controls", async ({ page }) => {
      const errors: string[] = [];
      await open(page, `/${theme}.html?pack=christmas-luxe&els=${ALL}`, errors);
      expect(errors).toEqual([]);
      await expect(page.locator(".gf-fx canvas")).toHaveCount(1);
      // Decor layers never take pointer events.
      const pe = await page.evaluate(() => [...document.querySelectorAll(".gf-fx, .gf-pg")].map((n) => getComputedStyle(n).pointerEvents));
      expect(pe.every((v) => v === "none")).toBe(true);
      for (const sel of [".header__icon--cart", ".header__menu-item", "button[name=add]", ".shopify-payment-button__button"]) {
        expect((await clickable(page, sel)).every(Boolean), `${sel} is covered`).toBe(true);
      }
      await page.mouse.wheel(0, 600);
      await page.waitForTimeout(300);
      expect(await page.evaluate(() => window.__cls)).toBeLessThan(0.001);
    });
  });
}

test("cart icon stays clickable with every style", async ({ page }) => {
  for (const style of ["cartoon", "doodle", "classic", "minimal", "kawaii", "watercolor", "retro", "pixel", "flat", "luxe", "papercut", "neon", "clay", "folk"]) {
    await open(page, `/dawn-index.html?pack=christmas-${style}&els=${ALL}`);
    expect(await clickable(page, ".header__icon--cart")).toEqual([true]);
    await page.locator(".header__icon--cart").click({ trial: true });
  }
});

test("prefers-reduced-motion renders still decor with no animation loop", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, `/dawn-index.html?pack=christmas-flat&els=${ALL}&mobile-all`);
  const s = await page.evaluate(() => ({ static: window.Glintfox.scene?.staticMode, running: window.Glintfox.scene?.field?.running ?? false }));
  expect(s).toEqual({ static: true, running: false });
  await expect(page.locator(".gf-hd")).toBeVisible();
});

test("pause control stops animation and persists", async ({ page }) => {
  await open(page, `/dawn-index.html?pack=winter-flat&els=particles`);
  const pause = page.getByRole("button", { name: "Pause decorations" });
  await expect(pause).toBeVisible();
  await pause.click();
  expect(await page.evaluate(() => window.Glintfox.scene?.field?.running)).toBe(false);
  await page.reload();
  await page.waitForSelector(".gf-fx", { state: "attached" });
  await expect(page.getByRole("button", { name: "Play decorations" })).toHaveAttribute("aria-pressed", "true");
});

test("decor hides while the cart drawer is open", async ({ page }) => {
  await open(page, `/dawn-product.html?pack=christmas-luxe&els=${ALL}`);
  // The closed drawer and search box carry aria-modal="true" too: they must not count as open.
  await expect(page.locator(".gf-fx")).not.toHaveClass(/gf-hide/);
  await page.evaluate(() => {
    document.querySelector("cart-drawer")!.classList.add("active");
    document.body.classList.add("overflow-hidden");
  });
  await expect(page.locator(".gf-fx")).toHaveClass(/gf-hide/);
  expect(await page.evaluate(() => window.Glintfox.scene?.field?.running)).toBe(false);
  await expect(page.locator("#checkout")).toBeInViewport({ ratio: 1 }); // the drawer slides in
  expect(await clickable(page, "#checkout")).toEqual([true]);
  await page.locator(".drawer__close").click();
  await expect(page.locator(".gf-fx")).not.toHaveClass(/gf-hide/);
});

test("garland spans the full width and top corners show below the header", async ({ page }) => {
  // The closed search box in the header is faded out but still has a size: it must not cut the garland short.
  await open(page, `/dawn-index.html?pack=christmas-flat&els=header,corners&mobile-all`);
  const check = async () => {
    const g = await page.evaluate(() => {
      const art = [...document.querySelectorAll(".gf-hd svg path")].map((p) => p.getBoundingClientRect()).filter((r) => r.width > 0);
      const corners = [...document.querySelectorAll<HTMLElement>(".gf-cn")].map((n) => ({ pos: n.dataset.pos, shown: getComputedStyle(n).display !== "none", top: Math.round(n.getBoundingClientRect().top) }));
      return { left: Math.min(...art.map((r) => r.left)), right: Math.max(...art.map((r) => r.right)), width: innerWidth, headerBottom: Math.round(document.querySelector("sticky-header")!.getBoundingClientRect().bottom), corners };
    });
    expect(g.left).toBeLessThan(80);
    expect(g.right).toBeGreaterThan(g.width - 80);
    expect(g.corners.map((c) => c.pos)).toEqual(["tl", "tr"]);
    for (const c of g.corners) {
      expect(c.shown, c.pos).toBe(true);
      expect(c.top, c.pos).toBeGreaterThanOrEqual(g.headerBottom);
    }
  };
  await check();
  // Menu links and icons flush with the header's bottom edge (Sense, Trade): only their padding reaches
  // below it, which must not hide the corners or break up the garland.
  await page.addStyleTag({ content: ".header{padding-bottom:0;align-items:end}.header__icon{height:44px}" });
  await page.evaluate(() => window.Glintfox.scene?.refresh());
  await page.waitForTimeout(300);
  await check();
});

test("Horizon: garland hangs below the header, not the announcement bar, across the full width", async ({ page }) => {
  await open(page, `/horizon-index.html?pack=christmas-flat&els=header,corners&mobile-all`);
  const g = await page.evaluate(() => {
    const art = [...document.querySelectorAll(".gf-hd svg path")].map((p) => p.getBoundingClientRect()).filter((r) => r.width > 0);
    return {
      left: Math.min(...art.map((r) => r.left)),
      right: Math.max(...art.map((r) => r.right)),
      top: Math.round(document.querySelector(".gf-hd")!.getBoundingClientRect().top),
      width: innerWidth,
      headerBottom: Math.round(document.querySelector("header-component")!.getBoundingClientRect().bottom),
      barBottom: Math.round(document.querySelector(".announcement-bar")!.getBoundingClientRect().bottom),
    };
  });
  expect(g.headerBottom).toBeGreaterThan(g.barBottom + 40);
  expect(g.top).toBe(g.headerBottom);
  expect(g.left).toBeLessThan(80);
  expect(g.right).toBeGreaterThan(g.width - 80);
  for (const sel of [".menu-list__link", ".header-actions__action"]) expect((await clickable(page, sel)).every(Boolean), sel).toBe(true);
});

test("on screen: garland and top corners keep up with a sticky header every frame", async ({ page }) => {
  await open(page, `/dawn-index.html?pack=christmas-flat&els=header,corners&mobile-all`);
  const worst = await page.evaluate(async () => {
    const frame = () => new Promise((r) => requestAnimationFrame(r));
    const top = (sel: string) => document.querySelector(sel)!.getBoundingClientRect().top;
    let worst = 0;
    for (let i = 0; i < 30; i++) {
      scrollBy(0, 37);
      await frame();
      await frame();
      const hb = document.querySelector("sticky-header")!.getBoundingClientRect().bottom;
      worst = Math.max(worst, Math.abs(top(".gf-hd") - hb), Math.abs(top(".gf-cn[data-pos=tl]") - hb));
    }
    return worst;
  });
  expect(worst).toBeLessThanOrEqual(1);
});

test("scroll away: garland and corners stay at the top of the page", async ({ page }) => {
  await open(page, `/dawn-index.html?pack=christmas-flat&els=header,corners&mobile-all&scroll=away`);
  const at = () =>
    page.evaluate(() => ({
      header: Math.round(document.querySelector("sticky-header")!.getBoundingClientRect().bottom),
      garland: Math.round(document.querySelector(".gf-hd")!.getBoundingClientRect().top),
      corners: [...document.querySelectorAll<HTMLElement>(".gf-cn")].map((n) => Math.round(n.getBoundingClientRect().top)),
    }));
  const start = await at();
  expect(start.garland).toBe(start.header);
  expect(start.corners).toEqual([start.header, start.header]);
  await page.evaluate(() => scrollTo(0, 400));
  await page.waitForTimeout(400);
  const later = await at();
  expect(later.garland).toBe(start.header - 400);
  expect(later.corners).toEqual([start.header - 400, start.header - 400]);
  // Loaded already scrolled (back button): nothing shows under the stuck header; at the top it is in place.
  await page.reload();
  await page.waitForSelector(".gf-hd", { state: "attached" });
  await page.waitForTimeout(800);
  const reloaded = await page.evaluate(() => ({ y: scrollY, hidden: getComputedStyle(document.querySelector(".gf-hd")!).visibility === "hidden" }));
  if (reloaded.y > 1) expect(reloaded.hidden).toBe(true);
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(400);
  expect((await at()).garland).toBe(start.header);
});

test("countdown is announced as a timer and the code can be copied", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await open(page, `/dawn-index.html?pack=black-friday-flat&els=ribbon`);
  const timer = page.getByRole("timer");
  await expect(timer).toHaveText(/3 days/);
  await page.getByRole("button", { name: "Copy discount code HOLIDAY20" }).click();
  await expect(page.getByRole("status")).toHaveText(/copied/i);
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("HOLIDAY20");
});

test("shoppers see controls, promo text and the countdown in their language", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium");
  await open(page, `/dawn-index.html?pack=christmas-classic&els=particles,ribbon&lang=de`);
  await expect(page.getByRole("button", { name: "Dekoration pausieren" })).toBeVisible();
  await expect(page.getByText("Frohe Weihnachten")).toBeVisible();
  // The promo bar (Black Friday) carries the countdown and the code.
  await open(page, `/dawn-index.html?pack=black-friday-flat&els=ribbon&lang=de`);
  await expect(page.getByRole("timer")).toHaveText(/Endet in 3 Tage/);
  await expect(page.getByRole("button", { name: "Rabattcode HOLIDAY20 kopieren" })).toBeVisible();
});

test("?glintfox=off disables everything", async ({ page }) => {
  await page.goto(`/dawn-index.html?pack=christmas-luxe&els=${ALL}&glintfox=off`);
  await page.waitForTimeout(800);
  await expect(page.locator(".gf-fx")).toHaveCount(0);
});

test("decor never lowers text contrast below AA", async ({ page }) => {
  // Text-safe mode clears particles over text boxes, so text keeps the
  // contrast the theme gave it. Sample the canvas behind visible text.
  await open(page, `/dawn-index.html?pack=christmas-flat&els=particles`);
  const worst = await alphaUnderText(page);
  expect(worst.alpha, `particles over ${worst.el}`).toBeLessThan(3); // nothing drawn over text (allowing antialiasing at box edges)
});

test("decor keeps text clear while the page scrolls", async ({ page }) => {
  // The canvas is fixed and the text moves under it: the cleared boxes must follow every frame.
  await open(page, `/dawn-index.html?pack=christmas-flat&els=particles`);
  const worst = await alphaUnderText(page, 23);
  expect(worst.alpha, `particles over ${worst.el} in frame ${worst.frame}`).toBeLessThan(3);
});

test("new falling effects render", async ({ page }) => {
  for (const pack of ["halloween-cartoon", "easter-kawaii", "new-year-luxe"]) {
    const errors: string[] = [];
    await open(page, `/dawn-index.html?pack=${pack}&els=particles`, errors);
    expect(errors).toEqual([]);
    const s = await page.evaluate(() => {
      const sc = window.Glintfox.scene as unknown as { o: { pack: { elements: { particles: { shape: string } } } }; field?: { count: number } };
      return { shape: sc.o.pack.elements.particles.shape, count: sc.field?.count ?? 0 };
    });
    expect(["bats", "eggs", "fireworks"]).toContain(s.shape);
    expect(s.count).toBeGreaterThan(0);
  }
});
