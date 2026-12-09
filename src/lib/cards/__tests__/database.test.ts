import { describe, expect, it } from "vitest";
import type { Card, SpendCategory } from "../../types";
import { CARD_DATABASE, validateCardCatalog } from "../database";

function healthyCard(overrides: Partial<Card> = {}): Card {
  return {
    id: "test-card",
    issuer: "Test",
    cardName: "Test Card",
    cardNetwork: "visa",
    annualFee: 0,
    foreignTransactionFee: 0,
    baseRewardRate: 2,
    rewardCurrency: "USD",
    rewardProgram: "Cash",
    welcomeOffer: null,
    categoryRewards: [],
    credits: [],
    benefits: [],
    transferPartners: [],
    applicationRules: [],
    productFamily: "test",
    businessOrPersonal: "personal",
    complexity: "simple",
    hasLounge: false,
    hasHotelBenefits: false,
    hasAirlineBenefits: false,
    tags: ["cashback"],
    lastVerifiedAt: "2025-01-01",
    sourceReferences: [],
    active: true,
    ...overrides,
  };
}

describe("validateCardCatalog", () => {
  it("accepts the shipped card database", () => {
    expect(validateCardCatalog(CARD_DATABASE)).toEqual([]);
  });

  it("accepts a catalog with valid reward rules", () => {
    const catalog = [
      healthyCard({
        categoryRewards: [
          {
            category: "dining",
            multiplier: 3,
            rewardType: "points",
            cap: 1500,
            period: "quarterly",
            effectiveFrom: "2024-01-01",
            effectiveTo: null,
            lastVerifiedAt: "2025-01-01",
          },
          {
            category: "groceries",
            multiplier: 2,
            rewardType: "cashback",
            cap: null,
            period: "permanent",
            effectiveFrom: "2024-01-01",
            effectiveTo: null,
            lastVerifiedAt: "2025-01-01",
          },
        ],
      }),
    ];
    expect(validateCardCatalog(catalog)).toEqual([]);
  });

  it("flags a reward rule with an empty category", () => {
    const catalog = [
      healthyCard({
        categoryRewards: [
          {
            category: "  " as SpendCategory,
            multiplier: 2,
            rewardType: "cashback",
            cap: null,
            period: "permanent",
            effectiveFrom: "2024-01-01",
            effectiveTo: null,
            lastVerifiedAt: "2025-01-01",
          },
        ],
      }),
    ];
    const issues = validateCardCatalog(catalog);
    expect(issues).toHaveLength(1);
    expect(issues[0]!.cardId).toBe("test-card");
    expect(issues[0]!.message).toContain("empty category");
  });

  it("flags a non-positive multiplier", () => {
    const catalog = [
      healthyCard({
        categoryRewards: [
          {
            category: "dining",
            multiplier: 0,
            rewardType: "cashback",
            cap: null,
            period: "permanent",
            effectiveFrom: "2024-01-01",
            effectiveTo: null,
            lastVerifiedAt: "2025-01-01",
          },
        ],
      }),
    ];
    const issues = validateCardCatalog(catalog);
    expect(issues).toHaveLength(1);
    expect(issues[0]!.message).toContain("positive multiplier");
  });

  it("flags a negative cap", () => {
    const catalog = [
      healthyCard({
        categoryRewards: [
          {
            category: "dining",
            multiplier: 3,
            rewardType: "cashback",
            cap: -100,
            period: "quarterly",
            effectiveFrom: "2024-01-01",
            effectiveTo: null,
            lastVerifiedAt: "2025-01-01",
          },
        ],
      }),
    ];
    const issues = validateCardCatalog(catalog);
    expect(issues).toHaveLength(1);
    expect(issues[0]!.message).toContain("cap");
  });

  it("flags a negative base reward rate", () => {
    const catalog = [healthyCard({ baseRewardRate: -1 })];
    const issues = validateCardCatalog(catalog);
    expect(issues).toHaveLength(1);
    expect(issues[0]!.message).toContain("baseRewardRate");
  });

  it("reports multiple issues across cards", () => {
    const catalog = [
      healthyCard({
        id: "bad-a",
        categoryRewards: [
          {
            category: "" as SpendCategory,
            multiplier: 0,
            rewardType: "cashback",
            cap: null,
            period: "permanent",
            effectiveFrom: "2024-01-01",
            effectiveTo: null,
            lastVerifiedAt: "2025-01-01",
          },
        ],
      }),
      healthyCard({ id: "bad-b", baseRewardRate: -5 }),
    ];
    const issues = validateCardCatalog(catalog);
    expect(issues).toHaveLength(3);
    expect(new Set(issues.map((i) => i.cardId))).toEqual(new Set(["bad-a", "bad-b"]));
  });
});

describe("validateCardCatalog extended checks", () => {
  it("flags an unknown reward type", () => {
    const catalog = [
      healthyCard({
        categoryRewards: [
          {
            category: "dining",
            multiplier: 3,
            rewardType: "vouchers" as unknown as "cashback",
            cap: null,
            period: "permanent",
            effectiveFrom: "2024-01-01",
            effectiveTo: null,
            lastVerifiedAt: "2025-01-01",
          },
        ],
      }),
    ];
    const issues = validateCardCatalog(catalog);
    expect(issues).toHaveLength(1);
    expect(issues[0]!.message).toContain("unknown rewardType");
  });

  it("flags a reward rule whose terms have expired", () => {
    const catalog = [
      healthyCard({
        categoryRewards: [
          {
            category: "dining",
            multiplier: 3,
            rewardType: "cashback",
            cap: null,
            period: "permanent",
            effectiveFrom: "2024-01-01",
            effectiveTo: "2024-06-01",
            lastVerifiedAt: "2025-01-01",
          },
        ],
      }),
    ];
    const issues = validateCardCatalog(catalog);
    expect(issues).toHaveLength(1);
    expect(issues[0]!.message).toContain("in the past");
  });

  it("ignores a future effectiveTo", () => {
    const catalog = [
      healthyCard({
        categoryRewards: [
          {
            category: "dining",
            multiplier: 3,
            rewardType: "cashback",
            cap: null,
            period: "permanent",
            effectiveFrom: "2024-01-01",
            effectiveTo: "2099-01-01",
            lastVerifiedAt: "2025-01-01",
          },
        ],
      }),
    ];
    expect(validateCardCatalog(catalog)).toEqual([]);
  });

  it("flags duplicate card ids", () => {
    const card = healthyCard();
    const issues = validateCardCatalog([card, healthyCard()]);
    expect(issues).toHaveLength(1);
    expect(issues[0]!.message).toContain("duplicate card id");
  });
});
