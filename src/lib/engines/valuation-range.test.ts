import { describe, expect, it } from "vitest";
import { DEFAULT_VALUATIONS, mergeValuations } from "./valuation";

describe("mergeValuations", () => {
  it("ignores negative and non-finite point values", () => {
    const merged = mergeValuations(
      [-1, NaN, Infinity].map((centsPerPoint) => ({
        currency: "USD",
        centsPerPoint,
        label: "Bad",
        isUserDefined: true,
      }))
    );
    expect(merged).toEqual(DEFAULT_VALUATIONS);
  });
});
