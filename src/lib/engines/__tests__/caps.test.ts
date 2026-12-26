import { describe, expect, it } from "vitest";
import { CARD_DATABASE } from "../../cards/database";
import { emptySpending, estimateCategoryRewards, optimizeSpending } from "../spending";
import { DEFAULT_VALUATIONS } from "../valuation";

const card = { ...CARD_DATABASE[0]!, rewardCurrency: "USD" };
const dining = {
  category: "dining" as const,
  multiplier: 5,
  rewardType: "cashback" as const,
  cap: 500,
  period: "monthly" as const,
  effectiveFrom: "2020-01-01",
  effectiveTo: null,
  lastVerifiedAt: "2026-01-01",
};
const capped = { ...card, baseRewardRate: 1, categoryRewards: [dining] };
const rewards = (spend: number) =>
  estimateCategoryRewards(capped, "dining", spend, DEFAULT_VALUATIONS);

describe("reward caps", () => {
  it("earns the elevated rate up to exactly the annualized cap", () => {
    expect(rewards(6000)).toBeCloseTo(300);
  });

  it("falls back to the base rate above the cap", () => {
    expect(rewards(7000)).toBeCloseTo(310);
  });

  it("values spend above the cap in the card's own currency", () => {
    const pointsCard = { ...capped, rewardCurrency: "Test Points", tags: [] };
    const above = estimateCategoryRewards(pointsCard, "dining", 7000, DEFAULT_VALUATIONS);
    const onlyBase = estimateCategoryRewards(
      { ...pointsCard, categoryRewards: [] },
      "dining",
      1000,
      DEFAULT_VALUATIONS
    );
    expect(above).toBeCloseTo(300 + onlyBase);
  });

  it("earns nothing on zero or negative spend", () => {
    expect(rewards(0)).toBe(0);
    expect(rewards(-100)).toBe(0);
  });

  it("routes a category to the card worth more after its cap", () => {
    const flat = { ...card, id: "flat", baseRewardRate: 3, categoryRewards: [] };
    const spending = emptySpending();
    spending.mode = "annual";
    spending.amounts.dining = 100_000;
    const { routing } = optimizeSpending([capped, flat], spending, DEFAULT_VALUATIONS);
    expect(routing.find((row) => row.category === "dining")?.cardId).toBe("flat");
  });
});
