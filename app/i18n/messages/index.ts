import type { Lang } from "@glintfox/core";
import { en, type Messages } from "../en";
import { cs } from "./cs";
import { da } from "./da";
import { de } from "./de";
import { es } from "./es";
import { fi } from "./fi";
import { fr } from "./fr";
import { it } from "./it";
import { nb } from "./nb";
import { nl } from "./nl";
import { pl } from "./pl";
import { pt } from "./pt";
import { sv } from "./sv";

/** Admin text for every supported language. Only the chosen one is sent to the browser. */
export const MESSAGES: Record<Lang, Messages> = { en, de, fr, es, it, nl, pt, pl, sv, da, nb, fi, cs };
