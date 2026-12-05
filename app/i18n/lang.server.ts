import { langFromAcceptLanguage, LANGS, matchLang, type Lang } from "@glintfox/core";
import prisma from "../db.server";
import { MESSAGES } from "./messages";
import type { Messages } from "./en";

import polarisCs from "@shopify/polaris/locales/cs.json";
import polarisDa from "@shopify/polaris/locales/da.json";
import polarisDe from "@shopify/polaris/locales/de.json";
import polarisEn from "@shopify/polaris/locales/en.json";
import polarisEs from "@shopify/polaris/locales/es.json";
import polarisFi from "@shopify/polaris/locales/fi.json";
import polarisFr from "@shopify/polaris/locales/fr.json";
import polarisIt from "@shopify/polaris/locales/it.json";
import polarisNb from "@shopify/polaris/locales/nb.json";
import polarisNl from "@shopify/polaris/locales/nl.json";
import polarisPl from "@shopify/polaris/locales/pl.json";
import polarisPt from "@shopify/polaris/locales/pt-PT.json";
import polarisSv from "@shopify/polaris/locales/sv.json";

const POLARIS: Record<Lang, unknown> = {
  en: polarisEn, de: polarisDe, fr: polarisFr, es: polarisEs, it: polarisIt, nl: polarisNl, pt: polarisPt,
  pl: polarisPl, sv: polarisSv, da: polarisDa, nb: polarisNb, fi: polarisFi, cs: polarisCs,
};

/** Remembers the Shopify admin language between page loads (Shopify only sends `locale` on the first one). */
const COOKIE = "glintfox_lang";

function cookieLang(request: Request): Lang | null {
  const m = (request.headers.get("cookie") ?? "").match(/(?:^|;\s*)glintfox_lang=([a-z]{2})/);
  return matchLang(m?.[1]);
}

export interface AdminLang {
  lang: Lang;
  /** The merchant's choice in Settings, or "auto". */
  pref: Lang | "auto";
  /** Set-Cookie value to store an auto-detected language, if it changed. */
  cookie?: string;
}

/**
 * The admin's language: the merchant's choice in Settings, else the Shopify
 * admin's language (the `locale` URL parameter, remembered in a cookie), else
 * the browser's, else English.
 */
export async function resolveLang(request: Request, shop?: string): Promise<AdminLang> {
  const row = shop ? await prisma.shop.findUnique({ where: { shop }, select: { adminLang: true } }) : null;
  const chosen = matchLang(row?.adminLang);
  const fromParam = matchLang(new URL(request.url).searchParams.get("locale"));
  const fromCookie = cookieLang(request);
  const auto = fromParam ?? fromCookie ?? langFromAcceptLanguage(request.headers.get("accept-language")) ?? "en";
  const cookie = fromParam && fromParam !== fromCookie ? `${COOKIE}=${fromParam}; Path=/; Max-Age=31536000; SameSite=None; Secure; Partitioned` : undefined;
  return { lang: chosen ?? auto, pref: chosen ?? "auto", cookie };
}

/** Lang for actions and loaders that only need to format or create content. */
export async function langOf(request: Request, shop?: string): Promise<Lang> {
  return (await resolveLang(request, shop)).lang;
}

export function messagesFor(lang: Lang): Messages {
  return MESSAGES[lang];
}

export function polarisFor(lang: Lang) {
  return POLARIS[lang] as typeof polarisEn;
}

export async function setAdminLang(shop: string, pref: string): Promise<void> {
  const l = matchLang(pref);
  await prisma.shop.update({ where: { shop }, data: { adminLang: l && (LANGS as readonly string[]).includes(l) ? l : null } });
}
