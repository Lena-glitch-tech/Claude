import type { Style } from "@glintfox/core";
import { MOTIFS } from "../art/motifs";
import { addArt } from "../art/registry";
import cartoon from "./cartoon";
import classic from "./classic";
import clay from "./clay";
import doodle from "./doodle";
import flat from "./flat";
import folk from "./folk";
import kawaii from "./kawaii";
import luxe from "./luxe";
import minimal from "./minimal";
import neon from "./neon";
import papercut from "./papercut";
import pixel from "./pixel";
import retro from "./retro";
import watercolor from "./watercolor";
import type { StyleKit } from "./types";

// The admin and the placement preview draw every occasion, so they register the whole library.
addArt(MOTIFS);

/** Every style kit — imported by the admin for previews. The storefront loads them one by one. */
export const KITS: Record<Style, StyleKit> = { cartoon, doodle, classic, minimal, kawaii, watercolor, retro, pixel, flat, luxe, papercut, neon, clay, folk };
export type { StyleKit } from "./types";
