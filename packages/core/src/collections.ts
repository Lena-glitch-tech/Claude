/**
 * Collections: how merchants browse and schedule decorations. Each collection
 * groups the occasions that share a look and a season, e.g. Winter Holidays
 * covers Christmas, Hanukkah and New Year. The storefront downloads the
 * ornament art one collection at a time (glintfox-art-<collection>.js).
 */
import type { Occasion } from "./types";

export const COLLECTIONS = [
  "winter-holidays", "valentines", "st-patricks", "spring-easter", "mothers-day", "fathers-day",
  "graduation", "usa", "summer", "back-to-school", "halloween-autumn", "sale", "more",
] as const;
export type Collection = (typeof COLLECTIONS)[number];

export interface CollectionMeta {
  id: Collection;
  label: string;
  /** One line for the gallery card. */
  blurb: string;
  /** When it shows, in words (the calendar has the exact dates). */
  when: string;
  occasions: Occasion[];
  /** Occasions "Queue my year" schedules by default for this collection. */
  queue: Occasion[];
  /** Occasion shown on the collection's gallery card. */
  lead: Occasion;
}

const C = (id: Collection, label: string, blurb: string, when: string, occasions: Occasion[], queue: Occasion[] = occasions): CollectionMeta => ({
  id, label, blurb, when, occasions, queue, lead: occasions[0],
});

export const COLLECTION_META: Record<Collection, CollectionMeta> = {
  "winter-holidays": C("winter-holidays", "Winter Holidays", "Christmas, Hanukkah and New Year. The snow-and-sparkle look works for everyone.", "Late November to early January", ["winter-holidays", "christmas", "hanukkah", "new-year", "winter"], ["winter-holidays"]),
  valentines: C("valentines", "Valentine's Day", "Hearts, roses and love letters.", "February 1–14", ["valentines"]),
  "st-patricks": C("st-patricks", "St. Patrick's Day", "Shamrocks, rainbows and pots of gold. Popular in the US, UK and Ireland.", "Around mid-March", ["st-patricks"]),
  "spring-easter": C("spring-easter", "Spring & Easter", "Pastels, painted eggs, chicks and blossoms.", "March to April", ["spring", "easter"]),
  "mothers-day": C("mothers-day", "Mother's Day", "Florals, bouquets and soft colours.", "Two weeks before the day, which varies by country (March in the UK, May in the US and most of Europe)", ["mothers-day"]),
  "fathers-day": C("fathers-day", "Father's Day", "Simpler and bolder: ties, mugs and tools.", "Two weeks before the day, which varies by country (March 19 in Spain and Italy, June in the US, UK and France)", ["fathers-day"]),
  graduation: C("graduation", "Graduation", "Caps, diplomas and confetti.", "May and June (mainly the US)", ["graduation"]),
  usa: C("usa", "Red, White & Blue (US)", "One patriotic look for Presidents' Day, Memorial Day, the 4th of July, Labor Day and Veterans Day.", "Around each of the five holidays", ["usa"]),
  summer: C("summer", "Summer", "Sun, palms, ice cream and beach days. Good for summer sales and Prime Day.", "June to August", ["summer"]),
  "back-to-school": C("back-to-school", "Back to School", "Pencils, notebooks, apples and backpacks.", "August to early September", ["back-to-school"]),
  "halloween-autumn": C("halloween-autumn", "Halloween & Autumn", "Pumpkins and spooky fun in October, then a fall-harvest look through US Thanksgiving.", "October, with the harvest look until Thanksgiving", ["halloween", "thanksgiving", "autumn"], ["halloween", "thanksgiving"]),
  sale: C("sale", "Sale", "A bold “deals” look for Black Friday, Cyber Monday, Boxing Day, the January sales or any promotion.", "Whenever a promotion is running", ["black-friday", "cyber-monday", "boxing-day", "january-sales", "flash-sale", "clearance", "grand-opening", "anniversary"], ["black-friday", "cyber-monday", "boxing-day", "january-sales"]),
  more: C("more", "More celebrations", "Lunar New Year, Ramadan & Eid and Diwali.", "Dates follow each calendar", ["lunar-new-year", "ramadan-eid", "diwali"]),
};

/** The collection an occasion belongs to (its art chunk). */
export const collectionOf = (o: Occasion): Collection =>
  (COLLECTIONS.find((c) => COLLECTION_META[c].occasions.includes(o)) ?? "more");
