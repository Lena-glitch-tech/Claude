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
  /** Motif ids drawn by the style renderers (see runtime/art/motifs). */
  motifs: string[];
  badge: string;
  ribbon: string;
  /** Sale events default to showing a ribbon with a countdown. */
  sale: boolean;
}

export const OCCASION_META: Record<Occasion, OccasionMeta> = {
  christmas: { id: "christmas", label: "Christmas", group: "seasonal", palette: ["#b3202a", "#1f6b3a", "#e6c068", "#ffffff"], particle: "snow", header: "lights", motifs: ["holly", "bauble", "star", "pine"], badge: "Holiday Pick", ribbon: "Merry Christmas", sale: false },
  winter: { id: "winter", label: "Winter", group: "seasonal", palette: ["#2f5d8a", "#a9cce3", "#e8f1f8", "#ffffff"], particle: "snow", header: "icicles", motifs: ["snowflake", "pine", "mitten"], badge: "Winter Warmer", ribbon: "Winter Collection", sale: false },
  halloween: { id: "halloween", label: "Halloween", group: "seasonal", palette: ["#e8731c", "#2b1d3a", "#7ac142", "#f5e6c8"], particle: "leaves", header: "bunting", motifs: ["pumpkin", "bat", "web", "moon"], badge: "Spooky Pick", ribbon: "Happy Halloween", sale: false },
  autumn: { id: "autumn", label: "Autumn", group: "seasonal", palette: ["#c4561b", "#8a3b12", "#e3a83b", "#f3e2c7"], particle: "leaves", header: "garland", motifs: ["leaf", "acorn", "mushroom"], badge: "Autumn Favourite", ribbon: "Hello Autumn", sale: false },
  spring: { id: "spring", label: "Spring", group: "seasonal", palette: ["#e98fb0", "#7fbf7f", "#f6d55c", "#fff6f9"], particle: "petals", header: "bunting", motifs: ["blossom", "tulip", "butterfly"], badge: "Fresh for Spring", ribbon: "Spring is here", sale: false },
  summer: { id: "summer", label: "Summer", group: "seasonal", palette: ["#f2a541", "#2aa7b8", "#f4e04d", "#fffaf0"], particle: "sparkles", header: "bunting", motifs: ["sun", "shell", "wave"], badge: "Summer Must-have", ribbon: "Summer Sale", sale: false },
  valentines: { id: "valentines", label: "Valentine's Day", group: "holiday", palette: ["#d6336c", "#f783ac", "#ffd6e0", "#ffffff"], particle: "hearts", header: "bunting", motifs: ["heart", "rose", "envelope"], badge: "Made with Love", ribbon: "Happy Valentine's Day", sale: false },
  easter: { id: "easter", label: "Easter", group: "holiday", palette: ["#a78bda", "#8fd3c1", "#ffe08a", "#fff8ee"], particle: "petals", header: "bunting", motifs: ["egg", "tulip", "bunnyEars"], badge: "Easter Treat", ribbon: "Happy Easter", sale: false },
  "lunar-new-year": { id: "lunar-new-year", label: "Lunar New Year", group: "holiday", palette: ["#c8102e", "#f2c14e", "#7a0019", "#fff4e0"], particle: "sparkles", header: "lights", motifs: ["lantern", "cloud", "coin"], badge: "Lucky Pick", ribbon: "Happy Lunar New Year", sale: false },
  "ramadan-eid": { id: "ramadan-eid", label: "Ramadan & Eid", group: "holiday", palette: ["#1d4e5f", "#d4af37", "#3b8b7e", "#f7f1e1"], particle: "sparkles", header: "lights", motifs: ["crescent", "lantern", "star"], badge: "Eid Gift", ribbon: "Ramadan Kareem", sale: false },
  diwali: { id: "diwali", label: "Diwali", group: "holiday", palette: ["#e8590c", "#c2255c", "#fcc419", "#fff4e6"], particle: "sparkles", header: "lights", motifs: ["diya", "rangoli", "star"], badge: "Festive Pick", ribbon: "Happy Diwali", sale: false },
  "new-year": { id: "new-year", label: "New Year", group: "holiday", palette: ["#1b1f3b", "#d4af37", "#c0c0c0", "#ffffff"], particle: "confetti", header: "lights", motifs: ["firework", "star", "clock"], badge: "New Year Pick", ribbon: "Happy New Year", sale: false },
  "black-friday": { id: "black-friday", label: "Black Friday", group: "sale", palette: ["#111111", "#f03e3e", "#ffd43b", "#ffffff"], particle: "confetti", header: "bunting", motifs: ["tag", "bolt", "percent"], badge: "Black Friday Deal", ribbon: "Black Friday Sale", sale: true },
  "cyber-monday": { id: "cyber-monday", label: "Cyber Monday", group: "sale", palette: ["#3b5bdb", "#15aabf", "#e64980", "#f8f9ff"], particle: "sparkles", header: "lights", motifs: ["cursor", "bolt", "pixel"], badge: "Cyber Deal", ribbon: "Cyber Monday Sale", sale: true },
  "flash-sale": { id: "flash-sale", label: "Flash Sale", group: "sale", palette: ["#f76707", "#fab005", "#212529", "#fff9db"], particle: "sparkles", header: "bunting", motifs: ["bolt", "tag", "clock"], badge: "Flash Deal", ribbon: "Flash Sale — ends soon", sale: true },
  clearance: { id: "clearance", label: "Clearance", group: "sale", palette: ["#e03131", "#ffe066", "#343a40", "#ffffff"], particle: "confetti", header: "bunting", motifs: ["tag", "percent", "box"], badge: "Clearance", ribbon: "Clearance — everything must go", sale: true },
  "grand-opening": { id: "grand-opening", label: "Grand Opening", group: "sale", palette: ["#7048e8", "#f59f00", "#12b886", "#fff"], particle: "confetti", header: "bunting", motifs: ["balloon", "ribbonBow", "star"], badge: "Opening Offer", ribbon: "We're open!", sale: true },
  anniversary: { id: "anniversary", label: "Anniversary", group: "sale", palette: ["#9c36b5", "#d4af37", "#f3d9fa", "#ffffff"], particle: "confetti", header: "bunting", motifs: ["balloon", "gift", "star"], badge: "Anniversary Pick", ribbon: "Celebrating our anniversary", sale: true },
};

export interface StyleMeta {
  id: Style;
  label: string;
  description: string;
}

export const STYLE_META: Record<Style, StyleMeta> = {
  classy: { id: "classy", label: "Classy", description: "Minimal gold and silver line art with subtle motion." },
  realistic: { id: "realistic", label: "Realistic", description: "Rich, lifelike textures: pine, soft snow, glowing bokeh." },
  doodle: { id: "doodle", label: "Doodle", description: "Hand-drawn, playful sketch lines with a little wobble." },
  flat: { id: "flat", label: "Flat / Modern", description: "Clean vector shapes that sit well with any brand." },
  retro: { id: "retro", label: "Retro", description: "Vintage palettes, offset prints and film grain." },
};

export const OCCASION_GROUP_LABELS: Record<OccasionGroup, string> = {
  seasonal: "Seasonal",
  holiday: "Holidays",
  sale: "Sale events",
};
