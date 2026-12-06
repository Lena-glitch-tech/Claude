import { describe, expect, it } from "vitest";
import {
  createPack,
  defaultConfig,
  langFromAcceptLanguage,
  localizePack,
  matchLang,
  mothersDay,
  parseConfig,
  planIssues,
  withDefaultTranslations,
} from "../src";

describe("language matching", () => {
  it("maps tags to supported languages", () => {
    expect(matchLang("de-AT")).toBe("de");
    expect(matchLang("PT-br")).toBe("pt");
    expect(matchLang("no")).toBe("nb");
    expect(matchLang("nn-NO")).toBe("nb");
    expect(matchLang("ja")).toBeNull();
    expect(matchLang(undefined)).toBeNull();
  });

  it("picks the first supported Accept-Language entry", () => {
    expect(langFromAcceptLanguage("ja-JP,ja;q=0.9,fr-CH;q=0.8,en;q=0.5")).toBe("fr");
    expect(langFromAcceptLanguage("zh-CN")).toBeNull();
    expect(langFromAcceptLanguage(null)).toBeNull();
  });
});

describe("pack translations", () => {
  it("names packs and writes default copy in the merchant's language", () => {
    const p = createPack("christmas", "classic", undefined, "de");
    expect(p.name).toContain("Weihnachten");
    expect(p.elements.ribbon.text).toBe("Frohe Weihnachten");
  });

  it("adds default translations only while the text is a default", () => {
    const p = createPack("christmas", "classic");
    const t = withDefaultTranslations(p, ["en", "de", "fr", "pt-BR", "ja"]);
    expect(t.elements.ribbon.tr?.de).toBe("Frohe Weihnachten");
    expect(t.elements.ribbon.tr?.fr).toBeTruthy();
    expect(t.elements.ribbon.tr?.pt).toBeTruthy();
    expect(t.elements.ribbon.tr?.en).toBeUndefined();
    expect(Object.keys(t.elements.ribbon.tr ?? {})).not.toContain("ja");

    const own = createPack("christmas", "classic");
    own.elements.ribbon.text = "Ho ho ho, 20% off everything";
    expect(withDefaultTranslations(own, ["de"]).elements.ribbon.tr).toBeUndefined();

    const mine = createPack("christmas", "classic");
    mine.elements.ribbon.tr = { de: "Mein eigener Text" };
    expect(withDefaultTranslations(mine, ["de"]).elements.ribbon.tr?.de).toBe("Mein eigener Text");
  });

  it("localizes ribbon and badge text, keeping the sale percentage", () => {
    const p = createPack("black-friday", "flat");
    p.elements.ribbon.tr = { de: "Black Friday Angebote" };
    p.elements.badges.text = "{discount} Deal";
    p.elements.badges.tr = { de: "{discount} Angebot" };
    p.elements.badges.items = { hat: "-30% Deal" };
    const de = localizePack(p, "de-CH");
    expect(de.elements.ribbon.text).toBe("Black Friday Angebote");
    expect(de.elements.badges.items.hat).toBe("-30% Angebot");
    expect(localizePack(p, "en")).toBe(p);
    expect(localizePack(p, undefined)).toBe(p);
  });

  it("reads Norwegian translations for no and nn", () => {
    const p = createPack("christmas", "classic");
    p.elements.ribbon.tr = { nb: "God jul" };
    expect(localizePack(p, "no").elements.ribbon.text).toBe("God jul");
    expect(localizePack(p, "nn").elements.ribbon.text).toBe("God jul");
  });

  it("parses tr maps and drops bad keys", () => {
    const cfg = defaultConfig();
    const p = createPack("christmas", "classic");
    cfg.packs = [p];
    const raw = JSON.parse(JSON.stringify(cfg));
    raw.packs[0].elements.ribbon.tr = { de: "Frohe Weihnachten", "pt-BR": "Feliz Natal", "<script>": "x", fr: 5, it: "x".repeat(200) };
    const out = parseConfig(raw).packs[0].elements.ribbon.tr!;
    expect(out.de).toBe("Frohe Weihnachten");
    expect(out["pt-br"]).toBe("Feliz Natal"); // keys are lowercased for lookup
    expect(out["<script>"]).toBeUndefined();
    expect(out.fr).toBeUndefined();
    expect((out.it ?? "").length).toBeLessThanOrEqual(80);
  });
});

describe("plan issues", () => {
  it("returns translatable codes", () => {
    const cfg = defaultConfig();
    cfg.poweredBy = false;
    const p = createPack("christmas", "luxe");
    cfg.packs = [p];
    cfg.activePackId = p.id;
    const issues = planIssues(cfg, "free");
    expect(issues.some((i) => (i.k as string) === "credit")).toBe(false); // the credit is opt-in on every plan
    expect(issues).toContainEqual({ k: "style", v: { style: "luxe", pack: p.name } });
    expect(planIssues(cfg, "growth")).toEqual([]);
  });
});

describe("Norway", () => {
  it("has Mother's Day on the second Sunday of February", () => {
    expect(mothersDay(2027, "NO")).toEqual([2027, 2, 14]);
  });
});
