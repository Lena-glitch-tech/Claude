import { OCCASION_MOTIFS } from "./motifs";
import type { HeaderKind, Occasion, ParticleShape, Style } from "./types";

export type OccasionGroup = "seasonal" | "holiday" | "sale";

export interface OccasionMeta {
  id: Occasion;
  label: string;
  group: OccasionGroup;
  /** Default brand-neutral palette: primary, secondary, accent, extra. */
  palette: string[];
  particle: ParticleShape;
  header: HeaderKind;
  badge: string;
  ribbon: string;
  /** Sale events default to showing a ribbon with a countdown. */
  sale: boolean;
  /**
   * Wins over lower numbers when scheduled windows overlap: seasons 0,
   * season-long events 5, holidays 10, sales 20. So Easter interrupts Spring,
   * the 4th of July interrupts Summer and Black Friday interrupts everything.
   */
  priority: number;
}

export const motifsFor = (o: Occasion): string[] => OCCASION_MOTIFS[o];

type M = Omit<OccasionMeta, "id" | "priority" | "sale"> & { priority?: number; sale?: boolean };
const PRIORITY: Record<OccasionGroup, number> = { seasonal: 0, holiday: 10, sale: 20 };

const META: Record<Occasion, M> = {
  "winter-holidays": { label: "Winter Holidays", group: "seasonal", palette: ["#2a5d8f", "#c9a227", "#9ec9e8", "#ffffff"], particle: "snow", header: "lights", badge: "Holiday Pick", ribbon: "Happy Holidays" },
  christmas: { label: "Christmas", group: "holiday", palette: ["#b3202a", "#1f6b3a", "#e6c068", "#ffffff"], particle: "snow", header: "lights", badge: "Holiday Pick", ribbon: "Merry Christmas" },
  hanukkah: { label: "Hanukkah", group: "holiday", palette: ["#1d4f9c", "#9aa7b8", "#e2b93b", "#ffffff"], particle: "sparkles", header: "lights", badge: "Hanukkah Gift", ribbon: "Happy Hanukkah" },
  "new-year": { label: "New Year", group: "holiday", palette: ["#1b1f3b", "#d4af37", "#c0c0c0", "#ffffff"], particle: "confetti", header: "lights", badge: "New Year Pick", ribbon: "Happy New Year" },
  winter: { label: "Winter", group: "seasonal", palette: ["#2f5d8a", "#a9cce3", "#e8f1f8", "#ffffff"], particle: "snow", header: "icicles", badge: "Winter Warmer", ribbon: "Winter Collection" },
  valentines: { label: "Valentine's Day", group: "holiday", palette: ["#d6336c", "#f783ac", "#ffd6e0", "#ffffff"], particle: "hearts", header: "bunting", badge: "Made with Love", ribbon: "Happy Valentine's Day" },
  "st-patricks": { label: "St. Patrick's Day", group: "holiday", palette: ["#1e8c45", "#7bc96f", "#e9b949", "#ffffff"], particle: "shamrocks", header: "bunting", badge: "Lucky Find", ribbon: "Happy St. Patrick's Day" },
  spring: { label: "Spring", group: "seasonal", palette: ["#e98fb0", "#7fbf7f", "#f6d55c", "#fff6f9"], particle: "petals", header: "vine", badge: "Fresh for Spring", ribbon: "Spring is here" },
  easter: { label: "Easter", group: "holiday", palette: ["#a78bda", "#8fd3c1", "#ffd86b", "#fff8ee"], particle: "petals", header: "bunting", badge: "Easter Treat", ribbon: "Happy Easter" },
  "mothers-day": { label: "Mother's Day", group: "holiday", palette: ["#d9668f", "#f2b8c6", "#8db87a", "#fffaf5"], particle: "petals", header: "vine", badge: "Gift for Mom", ribbon: "Happy Mother's Day" },
  "fathers-day": { label: "Father's Day", group: "holiday", palette: ["#1d3557", "#457b9d", "#f4a261", "#f1faee"], particle: "stars", header: "bunting", badge: "Gift for Dad", ribbon: "Happy Father's Day" },
  graduation: { label: "Graduation", group: "seasonal", priority: 5, palette: ["#14213d", "#fca311", "#8d99ae", "#ffffff"], particle: "confetti", header: "bunting", badge: "Grad Gift", ribbon: "Congrats, Grads!" },
  usa: { label: "Red, White & Blue", group: "holiday", palette: ["#bf0a30", "#002868", "#7f9cc9", "#ffffff"], particle: "stars", header: "fans", badge: "Holiday Deal", ribbon: "Celebrate the Red, White & Blue" },
  summer: { label: "Summer", group: "seasonal", palette: ["#f2a541", "#2aa7b8", "#f4e04d", "#fffaf0"], particle: "sparkles", header: "bunting", badge: "Summer Must-have", ribbon: "Summer Sale" },
  "back-to-school": { label: "Back to School", group: "seasonal", priority: 5, palette: ["#2f80ed", "#eb5757", "#f6c445", "#ffffff"], particle: "confetti", header: "bunting", badge: "Class Favorite", ribbon: "Back to School" },
  autumn: { label: "Autumn", group: "seasonal", palette: ["#c4561b", "#8a3b12", "#e3a83b", "#f3e2c7"], particle: "leaves", header: "vine", badge: "Autumn Favourite", ribbon: "Hello Autumn" },
  halloween: { label: "Halloween", group: "holiday", palette: ["#e8731c", "#2b1d3a", "#7ac142", "#f5e6c8"], particle: "leaves", header: "bunting", badge: "Spooky Pick", ribbon: "Happy Halloween" },
  thanksgiving: { label: "Fall Harvest & Thanksgiving", group: "holiday", palette: ["#b5541c", "#6b4226", "#e0a43a", "#f7ecd9"], particle: "leaves", header: "vine", badge: "Harvest Pick", ribbon: "Happy Thanksgiving" },
  "lunar-new-year": { label: "Lunar New Year", group: "holiday", palette: ["#c8102e", "#f2c14e", "#7a0019", "#fff4e0"], particle: "sparkles", header: "lights", badge: "Lucky Pick", ribbon: "Happy Lunar New Year" },
  "ramadan-eid": { label: "Ramadan & Eid", group: "holiday", palette: ["#1d4e5f", "#d4af37", "#3b8b7e", "#f7f1e1"], particle: "sparkles", header: "lights", badge: "Eid Gift", ribbon: "Ramadan Kareem" },
  diwali: { label: "Diwali", group: "holiday", palette: ["#e8590c", "#c2255c", "#fcc419", "#fff4e6"], particle: "sparkles", header: "lights", badge: "Festive Pick", ribbon: "Happy Diwali" },
  "black-friday": { label: "Black Friday", group: "sale", palette: ["#111111", "#f03e3e", "#ffd43b", "#ffffff"], particle: "confetti", header: "bunting", badge: "Black Friday Deal", ribbon: "Black Friday Sale" },
  "cyber-monday": { label: "Cyber Monday", group: "sale", palette: ["#3b5bdb", "#15aabf", "#e64980", "#f8f9ff"], particle: "sparkles", header: "lights", badge: "Cyber Deal", ribbon: "Cyber Monday Sale" },
  "boxing-day": { label: "Boxing Day", group: "sale", palette: ["#0b3d91", "#e63946", "#ffd166", "#ffffff"], particle: "confetti", header: "bunting", badge: "Boxing Day Deal", ribbon: "Boxing Day Sale" },
  "january-sales": { label: "January Sales", group: "sale", palette: ["#264653", "#e76f51", "#e9c46a", "#ffffff"], particle: "confetti", header: "bunting", badge: "Sale", ribbon: "January Sale — new year, new prices" },
  "flash-sale": { label: "Flash Sale", group: "sale", palette: ["#f76707", "#fab005", "#212529", "#fff9db"], particle: "sparkles", header: "bunting", badge: "Flash Deal", ribbon: "Flash Sale — ends soon" },
  clearance: { label: "Clearance", group: "sale", palette: ["#e03131", "#ffe066", "#343a40", "#ffffff"], particle: "confetti", header: "bunting", badge: "Clearance", ribbon: "Clearance — everything must go" },
  "grand-opening": { label: "Grand Opening", group: "sale", palette: ["#7048e8", "#f59f00", "#12b886", "#ffffff"], particle: "confetti", header: "bunting", badge: "Opening Offer", ribbon: "We're open!" },
  anniversary: { label: "Anniversary", group: "sale", palette: ["#9c36b5", "#d4af37", "#f3d9fa", "#ffffff"], particle: "confetti", header: "bunting", badge: "Anniversary Pick", ribbon: "Celebrating our anniversary" },
};

export const OCCASION_META = Object.fromEntries(
  Object.entries(META).map(([id, m]) => [id, { ...m, id, sale: m.group === "sale", priority: m.priority ?? PRIORITY[m.group] }]),
) as Record<Occasion, OccasionMeta>;

/** Default ribbon text for the Funny / Cartoon style: a pun instead of the plain greeting. */
export const CARTOON_PUNS: Partial<Record<Occasion, string>> = {
  "winter-holidays": "Snow much to love this season",
  christmas: "Have a holly jolly sale",
  hanukkah: "Eight nights of lights (and deals)",
  "new-year": "New year, new deals. Cheers to that!",
  winter: "Ice to see you! Cool deals inside",
  valentines: "You're one in a melon. Treat yourself",
  "st-patricks": "Shamrockin' deals. Feeling lucky?",
  spring: "Spring has sprung, and so have the deals",
  easter: "Some-bunny loves a good deal",
  "mothers-day": "Mom-umental gifts for a mom-azing mom",
  "fathers-day": "Dad-tastic deals. No dad jokes. OK, one",
  graduation: "Class dismissed. Deals in session",
  usa: "Stars, stripes and seriously good deals",
  summer: "Sun's out, deals out",
  "back-to-school": "Ace your shopping list",
  autumn: "Fall in love with these deals",
  halloween: "Boo-tiful deals, no tricks",
  thanksgiving: "Gobble up these deals",
  "black-friday": "Deals so good it's scary (in a good way)",
  "cyber-monday": "Click, click, hooray!",
  "boxing-day": "Out of the box deals",
  "january-sales": "New year, same great taste, lower prices",
  "flash-sale": "Blink and you'll miss it!",
  clearance: "Everything must go. Even this pun",
};

export interface StyleMeta {
  id: Style;
  label: string;
  description: string;
  /** Looks best on dark storefronts (neon tubes, gold foil). */
  dark?: boolean;
}

export const STYLE_META: Record<Style, StyleMeta> = {
  cartoon: { id: "cartoon", label: "Funny / Cartoon", description: "Goofy characters with googly eyes, big expressions and thick ink outlines." },
  doodle: { id: "doodle", label: "Doodle / Hand-drawn", description: "Sketchy pen lines and loose colour, like notebook-margin drawings." },
  classic: { id: "classic", label: "Classic / Traditional", description: "Vintage greeting-card richness: shaded ornaments, warm glow and fine detail." },
  minimal: { id: "minimal", label: "Minimal", description: "Clean single-weight lines, two colours and lots of white space." },
  kawaii: { id: "kawaii", label: "Cute / Kawaii", description: "Round, pastel and smiling: every ornament gets a happy little face." },
  watercolor: { id: "watercolor", label: "Watercolor", description: "Soft painted washes with bleeding edges and paper grain." },
  retro: { id: "retro", label: "Retro", description: "’50s–’80s print looks: faded inks, halftone dots and offset shadows." },
  pixel: { id: "pixel", label: "Pixel Art", description: "Crisp 8-bit sprites, like a classic video game." },
  flat: { id: "flat", label: "Flat / Modern", description: "Bold, clean vector shapes that sit well with any brand." },
  luxe: { id: "luxe", label: "Luxe / Elegant", description: "Gold-foil line art with a refined, high-end feel.", dark: true },
  papercut: { id: "papercut", label: "Paper Cut / Craft", description: "Layered paper cut-outs with soft shadows and stitched edges." },
  neon: { id: "neon", label: "Neon / Glow", description: "Bright glowing tubes. Best on dark themes, New Year and Halloween.", dark: true },
  clay: { id: "clay", label: "3D / Clay", description: "Soft, rounded, toy-like objects with a sculpted matte finish." },
  folk: { id: "folk", label: "Folk / Scandinavian", description: "Cosy folk patterns: stitched hearts, dots and simple bold motifs." },
};

export const OCCASION_GROUP_LABELS: Record<OccasionGroup, string> = {
  seasonal: "Seasonal",
  holiday: "Holidays",
  sale: "Sale events",
};
