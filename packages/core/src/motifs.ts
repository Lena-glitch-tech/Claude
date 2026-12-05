/** Motif ids per occasion (drawn by runtime/art/motifs). Split out so style chunks can import it without the rest of the metadata. */
import type { Occasion } from "./types";

export const OCCASION_MOTIFS: Record<Occasion, string[]> = {
  christmas: ["holly", "bauble", "star", "pine", "poinsettia", "bell", "candyCane", "stocking", "pinecone", "frostBauble"],
  winter: ["snowflake", "snowStellar", "icicles", "snowFern", "frostBauble", "snowPlate", "pine", "snowArrow", "mitten", "pinecone"],
  halloween: ["pumpkin", "bat", "web", "moon"],
  autumn: ["leaf", "acorn", "mushroom"],
  spring: ["blossom", "tulip", "butterfly"],
  summer: ["sun", "shell", "wave"],
  valentines: ["heart", "rose", "envelope"],
  easter: ["egg", "tulip", "bunnyEars"],
  "lunar-new-year": ["lantern", "cloud", "coin"],
  "ramadan-eid": ["crescent", "lantern", "star"],
  diwali: ["diya", "rangoli", "star"],
  "new-year": ["firework", "star", "clock"],
  "black-friday": ["tag", "bolt", "percent"],
  "cyber-monday": ["cursor", "bolt", "pixel"],
  "flash-sale": ["bolt", "tag", "clock"],
  clearance: ["tag", "percent", "box"],
  "grand-opening": ["balloon", "ribbonBow", "star"],
  anniversary: ["balloon", "gift", "star"],
};
