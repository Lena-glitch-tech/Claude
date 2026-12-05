import { describe, expect, it } from "vitest";
import { LANGS } from "@glintfox/core";
import { en } from "./en";
import { MESSAGES } from "./messages";
import { format } from "./index";

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

describe("admin messages", () => {
  it("has a catalog for every supported language", () => {
    expect(Object.keys(MESSAGES).sort()).toEqual([...LANGS].sort());
  });

  for (const lang of LANGS) {
    it(`${lang}: every key, same placeholders, nothing empty`, () => {
      const m = MESSAGES[lang];
      expect(Object.keys(m).sort()).toEqual(Object.keys(en).sort());
      for (const k of Object.keys(en) as (keyof typeof en)[]) {
        expect(m[k].trim(), `${lang} ${k}`).not.toBe("");
        expect(placeholders(m[k]), `${lang} ${k}`).toEqual(placeholders(en[k]));
      }
    });
  }

  it("fills placeholders and leaves unknown ones", () => {
    expect(format("Hi {name}, use {discount}", { name: "Ana" })).toBe("Hi Ana, use {discount}");
  });
});
