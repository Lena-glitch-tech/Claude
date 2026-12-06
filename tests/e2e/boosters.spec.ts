import { expect as baseExpect, test } from "@playwright/test";

// Boosters load after two idle waits (theme loader up to 3 s, then up to 2 s in the runtime), as in
// production. On a busy CI machine that can pass the default 5 s, so allow 10 s.
const expect = baseExpect.configure({ timeout: 10_000 });

/** Booster UI on the Dawn fixture (see scripts/fixture-server.mjs ?boost=…). */
const page0 = (boost: string, extra = "") => `/dawn-index.html?pack=christmas-classic&els=particles&boost=${boost}${extra}`;

test("free-shipping lights count up to the threshold", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(page0("ship", "&cart=3000"));
  const fs = page.locator(".gf-fs");
  await expect(fs).toContainText("away from free shipping");
  await expect(fs).toContainText("$20.00");
  await expect(fs).toHaveAttribute("role", "status");
  // 30 of 50 → 4 of 8 bulbs lit.
  await expect(page.locator(".gf-bulbs .gf-on")).toHaveCount(4);
  expect(errors).toEqual([]);
});

test("free shipping reached", async ({ page }) => {
  await page.goto(page0("ship", "&cart=6000"));
  await expect(page.locator(".gf-fs")).toContainText("unlocked free shipping");
});

test("delivery deadline picks the shopper's country and can be dismissed for good", async ({ page }) => {
  await page.goto(page0("deadline", "&country=US"));
  const pill = page.locator(".gf-dock .gf-pill", { hasText: "Order by" });
  await expect(pill).toHaveCount(1);
  const usDate = await pill.textContent();
  await page.goto(page0("deadline", "&country=FR"));
  // France has no own entry, so it gets the all-countries one (an earlier date).
  await expect(pill).not.toHaveText(usDate!);
  await pill.locator(".gf-x").click();
  await expect(pill).toHaveCount(0);
  await page.reload();
  await page.waitForTimeout(1500);
  await expect(page.locator(".gf-dock .gf-pill", { hasText: "Order by" })).toHaveCount(0);
});

test("advent calendar: today's door shows its code, future doors stay shut", async ({ page }) => {
  await page.goto(page0("advent"));
  const launcher = page.locator(".gf-dock button.gf-pill");
  await expect(launcher).toContainText("Day 3");
  await launcher.click();
  const dlg = page.locator("dialog.gf-adv");
  await expect(dlg).toBeVisible();
  await expect(dlg.locator(".gf-today")).toBeFocused();
  await dlg.locator(".gf-today").click();
  await expect(dlg.locator(".gf-codebtn")).toHaveText("DOOR3");
  await dlg.getByRole("button", { name: "Day 1", exact: true }).click();
  await expect(dlg).toContainText("This day's code has ended");
  await expect(dlg.locator(".gf-codebtn")).toHaveCount(0);
  await expect(dlg.getByRole("button", { name: /^Day 4\. Opens on/ })).toHaveAttribute("aria-disabled", "true");
  await page.keyboard.press("Escape");
  await expect(dlg).toBeHidden();
  await expect(launcher).toBeFocused();
});

test("catch-a-deal: the gift falls, parks, and reveals the same code to everyone", async ({ page }) => {
  await page.clock.install();
  await page.goto(page0("catch"));
  await page.clock.runFor(4000);
  await expect(page.locator(".gf-dock")).toHaveCount(1);
  await page.clock.runFor(20000);
  const gift = page.getByRole("button", { name: /gift is falling/ });
  await expect(gift).toBeVisible();
  await gift.click();
  await expect(page.locator(".gf-codebtn")).toHaveText("CAUGHT10");
  await expect(page.locator(".gf-codebtn")).toBeFocused();
  await page.reload();
  await page.clock.runFor(4000);
  await expect(page.locator(".gf-codebtn")).toHaveText("CAUGHT10");
});

test("southern shoppers get summer instead of snow", async ({ page }) => {
  await page.goto(page0("south", "&country=AU"));
  await page.waitForFunction(() => !!(window as unknown as { Glintfox?: { scene?: unknown } }).Glintfox?.scene);
  const shape = await page.evaluate(() => (window as unknown as { Glintfox: { scene: { o: { pack: { elements: { particles: { shape: string } } } } } } }).Glintfox.scene.o.pack.elements.particles.shape);
  expect(shape).toBe("stars");
  await page.goto(page0("south", "&country=US"));
  await page.waitForFunction(() => !!(window as unknown as { Glintfox?: { scene?: unknown } }).Glintfox?.scene);
  expect(await page.evaluate(() => (window as unknown as { Glintfox: { scene: { o: { pack: { elements: { particles: { shape: string } } } } } } }).Glintfox.scene.o.pack.elements.particles.shape)).toBe("snow");
});

test("impact test only runs with analytics consent", async ({ page }) => {
  // No Shopify consent API on the page → unknown consent → no test, decorations show.
  await page.goto(page0("test"));
  await page.waitForSelector(".gf-fx", { state: "attached" });
  expect(await page.evaluate(() => localStorage.getItem("glintfox_ab"))).toBeNull();

  // Consent given: the shopper is put in a group and keeps it.
  await page.addInitScript(() => {
    (window as unknown as { Shopify: unknown }).Shopify = { customerPrivacy: { analyticsProcessingAllowed: () => true } };
  });
  await page.goto(page0("test"));
  await page.waitForFunction(() => !!localStorage.getItem("glintfox_ab"));
  const v = await page.evaluate(() => localStorage.getItem("glintfox_ab"));
  expect(v).toMatch(/^fixture:(h|d)$/);
  await page.waitForTimeout(1500);
  expect(await page.locator(".gf-fx").count()).toBe(v!.endsWith(":h") ? 0 : 1);

  // Consent withdrawn: the group is forgotten.
  await page.evaluate(() => document.dispatchEvent(new CustomEvent("visitorConsentCollected", { detail: { analyticsAllowed: false } })));
  expect(await page.evaluate(() => localStorage.getItem("glintfox_ab"))).toBeNull();
});

test("the dock stays out of the way of the cart and checkout buttons", async ({ page }) => {
  await page.goto(`/dawn-product.html?pack=christmas-classic&els=particles&boost=ship,deadline,advent&cart=1000`);
  await expect(page.locator(".gf-fs")).toBeVisible();
  for (const sel of [".header__icon--cart", "button[name=add]"]) {
    const ok = await page.evaluate((s) => {
      const n = document.querySelector<HTMLElement>(s)!;
      const r = n.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return !!hit && (n === hit || n.contains(hit));
    }, sel);
    expect(ok, `${sel} is covered`).toBe(true);
  }
});

test("free-shipping lights go on to a second goal", async ({ page }) => {
  await page.goto(page0("ship,gift", "&cart=6000"));
  const fs = page.locator(".gf-fs");
  await expect(fs).toContainText("unlocked free shipping");
  await expect(fs).toContainText("$20.00 away from a free mug");
  // 60 of 50→80: a third of the way to the second goal, 2 of 8 bulbs.
  await expect(page.locator(".gf-bulbs .gf-on")).toHaveCount(2);
  await page.goto(page0("ship,gift", "&cart=9000"));
  await expect(fs).toContainText("You've unlocked a free mug!");
  await expect(page.locator(".gf-bulbs .gf-on")).toHaveCount(8);
});

test("shipping cut-off counts down to today's last order time", async ({ page }) => {
  await page.goto(page0("cutoff"));
  const pill = page.locator(".gf-dock .gf-pill", { hasText: "to ship today" });
  await expect(pill).toHaveText(/Order within (\d+h )?\d+m to ship today/);
  await pill.locator(".gf-x").click();
  await expect(pill).toHaveCount(0);
});

test("advent door shows the merchant's picture and a product", async ({ page }) => {
  await page.route("https://cdn.glintfox.test/**", (r) => r.fulfill({ path: "extensions/glintfox-theme/assets/glintfox-bokeh.png", contentType: "image/png" }));
  await page.goto(page0("advent"));
  await page.locator(".gf-dock button.gf-pill").click();
  const dlg = page.locator("dialog.gf-adv");
  await dlg.locator(".gf-today").click();
  await expect(dlg.locator("img.gf-art")).toHaveAttribute("src", "https://cdn.glintfox.test/door.png");
  const product = dlg.locator("a.gf-prod");
  await expect(product).toHaveText("Wool scarf");
  await expect(product).toHaveAttribute("href", "/products/wool-scarf");
  await expect(dlg.locator(".gf-codebtn")).toHaveText("DOOR3");
});

test("promo bar countdown repeats every day", async ({ page }) => {
  // The first end was 23 h ago: the countdown runs to the next one, about an hour from now.
  await page.goto(`/dawn-index.html?pack=black-friday-flat&els=ribbon&repeat=1`);
  await expect(page.getByRole("timer")).toHaveText(/Ends in (1 hour, )?\d+ minutes?/);
  await expect(page.locator(".gf-bar .gf-cd [aria-hidden]")).toHaveText(/^0[01]:\d\d:\d\d$/);
});

test("booster numbers: sent once per visit, only with analytics consent", async ({ page }) => {
  const sent: string[][] = [];
  await page.route("https://stats.glintfox.test/**", async (r) => {
    sent.push(JSON.parse(r.request().postData() || "[]"));
    await r.fulfill({ status: 204, headers: { "Access-Control-Allow-Origin": "*" } });
  });
  // Beacons are sent with fetch here so the route above sees them.
  await page.addInitScript(() => Object.defineProperty(navigator, "sendBeacon", { value: () => false }));
  const url = `/dawn-index.html?pack=black-friday-flat&els=ribbon&boost=ship,advent,stats&cart=6000`;

  // Unknown consent: nothing is sent.
  await page.goto(url);
  await expect(page.locator(".gf-fs")).toBeVisible();
  await page.waitForTimeout(3000);
  expect(sent).toEqual([]);

  await page.addInitScript(() => {
    (window as unknown as { Shopify: unknown }).Shopify = { customerPrivacy: { analyticsProcessingAllowed: () => true } };
  });
  await page.goto(url);
  await expect.poll(() => sent.flat().sort()).toEqual(["ad.v", "fs.g", "fs.v", "rb.v"]);
  await page.locator(".gf-dock button.gf-pill").click();
  await page.locator("dialog.gf-adv .gf-today").click();
  await page.locator("dialog.gf-adv").getByRole("button", { name: /^Day 2$/ }).click();
  await expect.poll(() => sent.flat().filter((k) => k === "ad.o")).toEqual(["ad.o"]); // once per visit
  // A reload in the same visit sends nothing new.
  const before = sent.flat().length;
  await page.reload();
  await expect(page.locator(".gf-fs")).toBeVisible();
  await page.waitForTimeout(3000);
  expect(sent.flat().length).toBe(before);
});
