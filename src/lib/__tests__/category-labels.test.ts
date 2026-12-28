import { describe, expect, it } from "vitest";
import { ALL_CATEGORIES, CATEGORY_LABELS, PRIMARY_CATEGORIES } from "../utils";

describe("CATEGORY_LABELS", () => {
  it("maps every spend category to a non-empty, capitalized label", () => {
    for (const category of ALL_CATEGORIES) {
      const label = CATEGORY_LABELS[category];
      expect(label, `missing label for ${category}`).toBeTruthy();
      expect(label.trim()).toBe(label);
      expect(label.trim().length, `label too short for ${category}`).toBeGreaterThan(0);
      expect(label[0]).toBe(label[0]!.toUpperCase());
    }
  });

  it("has no label entries for categories that no longer exist", () => {
    const known = new Set<string>(ALL_CATEGORIES);
    for (const key of Object.keys(CATEGORY_LABELS)) {
      expect(known.has(key), `orphan label key ${key}`).toBe(true);
    }
  });

  it("keeps the label record key set in sync with the category list", () => {
    expect(Object.keys(CATEGORY_LABELS).sort()).toEqual([...ALL_CATEGORIES].sort());
  });

  it("contains no duplicate categories or colliding display labels", () => {
    expect(new Set(ALL_CATEGORIES).size).toBe(ALL_CATEGORIES.length);
    const labels = Object.values(CATEGORY_LABELS);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("formats multi-word and fallback categories consistently", () => {
    expect(CATEGORY_LABELS.online).toBe("Online Shopping");
    expect(CATEGORY_LABELS.mobile_wallet).toBe("Mobile Wallet");
    expect(CATEGORY_LABELS.other).toBe("Everything Else");
  });
});

describe("PRIMARY_CATEGORIES", () => {
  it("contains unique entries that are all defined in ALL_CATEGORIES and labeled", () => {
    const known = new Set<string>(ALL_CATEGORIES);
    expect(new Set(PRIMARY_CATEGORIES).size).toBe(PRIMARY_CATEGORIES.length);
    for (const category of PRIMARY_CATEGORIES) {
      expect(known.has(category), `unknown primary category ${category}`).toBe(true);
      expect(CATEGORY_LABELS[category], `missing label for ${category}`).toBeTruthy();
    }
  });
});
