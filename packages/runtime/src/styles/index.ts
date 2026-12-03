import type { Style } from "@festoon/core";
import classy from "./classy";
import doodle from "./doodle";
import flat from "./flat";
import realistic from "./realistic";
import retro from "./retro";
import type { StyleKit } from "./types";

/** Every style kit — imported by the admin for previews. The storefront loads them one by one. */
export const KITS: Record<Style, StyleKit> = { classy, realistic, doodle, flat, retro };
export type { StyleKit } from "./types";
