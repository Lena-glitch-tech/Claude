import { OCCASION_META } from "../occasions";
import { OCCASIONS, STYLES, type GlintfoxConfig } from "../types";
import { defaultElements } from "./defaults";
import { parseConfig, type ParseDefaults } from "./parse";
import { parseBoost } from "../boost";

/** Occasion-aware defaults used by the admin (the storefront uses generic ones to stay small). */
export const OCCASION_DEFAULTS: ParseDefaults = {
  elements: defaultElements,
  palette: (o) => OCCASION_META[o].palette,
  ids: { occasions: OCCASIONS, styles: STYLES },
  boost: parseBoost,
};

/** parseConfig with occasion-aware defaults: use for admin drafts. */
export const parseDraft = (input: unknown, warnings?: string[]): GlintfoxConfig => parseConfig(input, warnings, OCCASION_DEFAULTS);
