#!/usr/bin/env node
/**
 * App Store screenshots (1600×900, no browser chrome) from the fixture storefront.
 * Start it first: node scripts/fixture-server.mjs 4180
 * Then: node scripts/listing-shots.mjs [http://localhost:4180]  → docs/listing/*.png
 * The fixture's test markers (store name, the hero's text-safe test label) are
 * swapped for a neutral demo shop.
 */
import { chromium } from "playwright";

const base = process.argv[2] || "http://localhost:4180";
const W = 1600;
const H = 900;
const SHOTS = [
  { file: "01-christmas-luxe.png", q: "pack=christmas-luxe&els=particles,header,corners,ribbon", alt: "Christmas, Luxe style: garland under the header, corner sprays, snow and a promo bar with countdown and code" },
  { file: "02-halloween-cartoon.png", q: "pack=halloween-cartoon&els=particles,header,corners,ribbon", alt: "Halloween, Funny/Cartoon style: bunting, bats and a promo bar" },
  { file: "03-boosters.png", q: "pack=christmas-classic&els=particles,header&boost=ship,gift,cutoff,advent,deadline&cart=6000", alt: "Boosters: free-shipping lights with a second goal, shipping cut-off timer, delivery deadline and advent calendar" },
  { file: "04-advent.png", q: "pack=christmas-kawaii&els=particles&boost=advent", alt: "Advent calendar: today's door with a picture, a code and a product", open: "advent" },
  { file: "05-new-year-neon.png", q: "pack=new-year-neon&els=particles,header,corners,ribbon&repeat=1", alt: "New Year, Neon style: fireworks and a daily flash-sale countdown" },
  { file: "06-easter-watercolor.png", q: "pack=easter-watercolor&els=particles,header,corners", alt: "Easter, Watercolor style: eggs, garland and corners" },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await page.route("https://cdn.glintfox.test/**", (r) => r.fulfill({ path: "brand/mascot/glintfox-mascot-lights.png", contentType: "image/png" }));
await page.route(`${base}/dawn-index.html*`, async (r) => {
  const res = await r.fetch();
  const html = (await res.text()).replaceAll("Fixture Goods", "Northwind &amp; Co").replaceAll("Winter%20collection", "");
  await r.fulfill({ response: res, body: html });
});
for (const s of SHOTS) {
  await page.goto(`${base}/dawn-index.html?${s.q}`);
  await page.waitForTimeout(2500);
  if (s.open === "advent") {
    await page.locator(".gf-dock button.gf-pill").first().click();
    await page.locator("dialog.gf-adv .gf-today").click();
    await page.waitForTimeout(600);
  }
  await page.mouse.move(W - 5, H - 5);
  await page.screenshot({ path: `docs/listing/${s.file}` });
  console.log(`docs/listing/${s.file}  alt: ${s.alt}`);
}
await browser.close();
