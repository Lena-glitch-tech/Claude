import { createContext, useContext, useMemo, type ReactNode } from "react";
import {
  collectionText,
  occasionLabel,
  styleDescription,
  styleLabel,
  type Collection,
  type Lang,
  type Occasion,
  type Style,
} from "@glintfox/core";
import { en, type Messages, type MsgKey } from "./en";

export type Vars = Record<string, string | number>;

/** Fills {name} placeholders; unknown ones are left as they are (e.g. "{discount}" shown as an example). */
export function format(s: string, v?: Vars): string {
  return v ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? String(v[k]) : m)) : s;
}

const Ctx = createContext<{ lang: Lang; messages: Messages }>({ lang: "en", messages: en });

export function I18nProvider({ lang, messages, children }: { lang: Lang; messages: Messages; children: ReactNode }) {
  const value = useMemo(() => ({ lang, messages }), [lang, messages]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Translations for the admin: `t("home.publish")`, plus catalogue names and dates in the same language. */
export function useI18n() {
  const { lang, messages } = useContext(Ctx);
  return useMemo(() => {
    const locale = lang === "nb" ? "nb-NO" : lang === "pt" ? "pt-PT" : lang;
    return {
      lang,
      t: (k: MsgKey, v?: Vars) => format(messages[k] ?? en[k], v),
      occ: (o: Occasion) => occasionLabel(o, lang),
      style: (s: Style) => styleLabel(s, lang),
      styleDesc: (s: Style) => styleDescription(s, lang),
      col: (c: Collection) => collectionText(c, lang),
      date: (d: Date | number, o: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) => new Date(d).toLocaleDateString(locale, o),
      dateTime: (d: Date | number, o?: Intl.DateTimeFormatOptions) => new Date(d).toLocaleString(locale, o),
    };
  }, [lang, messages]);
}

export type { MsgKey };
