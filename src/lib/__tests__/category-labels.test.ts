import { describe, expect, it } from "vitest";
import { ALL_CATEGORIES, CATEGORY_LABELS } from "../utils";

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
});
