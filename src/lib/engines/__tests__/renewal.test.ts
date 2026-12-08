import { describe, expect, it } from "vitest";
import { CARD_DATABASE } from "../../cards/database";
import type { OwnedCard, UserProfile } from "../../types";
import { emptySpending } from "../spending";
import { analyzeRenewals } from "../fees";
import { analyzeFeeRenewals } from "../renewal";
import { DEFAULT_VALUATIONS } from "../valuation";

function baseProfile(partial: Partial<UserProfile> = {}): UserProfile {
  const now = new Date().toISOString();
  return {
    onboardingComplete: true,
    creditScore: "good",
    income: "prefer_not",
    goals: [],
    preferredAirlines: [],
    preferredHotels: [],
    preferredTransferAirlines: [],
    preferredTransferHotels: [],
    paysInFull: true,
    discretionaryMonthlyTarget: null,
    cashbackVsPoints: "either",
    feeTolerance: "moderate",
    desiredComplexity: "moderate",
    rotatingCategoriesOk: true,
    internationalTravel: "occasional",
    travelFrequency: "occasional",
    businessInterest: false,
    ownedCards: [],
    applicationHistory: [],
    closedCards: [],
    planningNotes: "",
    spending: emptySpending(),
    valuations: [...DEFAULT_VALUATIONS],
    createdAt: now,
    updatedAt: now,
    ...partial,
  };
}

function owned(cardId: string): OwnedCard {
  return {
    cardId,
    openedAt: "2024-01-01",
    annualFeePaid: null,
    creditLimit: null,
    benefitsUsed: {},
    welcomeBonusCompleted: true,
    welcomeBonusValueRealized: 0,
  };
}

describe("analyzeFeeRenewals", () => {
  it("returns only cards with a non-zero annual fee", () => {
    const feeCard = CARD_DATABASE.find((c) => c.id === "chase-sapphire-preferred")!;
    const freeCard = CARD_DATABASE.find((c) => c.id === "chase-freedom-unlimited")!;
    expect(feeCard.annualFee).toBeGreaterThan(0);
    expect(freeCard.annualFee).toBe(0);

    const profile = baseProfile({
      ownedCards: [owned(feeCard.id), owned(freeCard.id)],
    });

    const result = analyzeFeeRenewals(profile, CARD_DATABASE);
    const ids = result.map((a) => a.cardId);

    expect(ids).toContain(feeCard.id);
    expect(ids).not.toContain(freeCard.id);
    for (const a of result) {
      expect(a.annualFee).toBeGreaterThan(0);
    }
  });

  it("excludes free cards that analyzeRenewals would still report", () => {
    const freeCard = CARD_DATABASE.find((c) => c.id === "chase-freedom-unlimited")!;
    const profile = baseProfile({
      ownedCards: [owned(freeCard.id)],
    });

    const all = analyzeRenewals(profile, CARD_DATABASE);
    expect(all.map((a) => a.cardId)).toContain(freeCard.id);

    const feeOnly = analyzeFeeRenewals(profile, CARD_DATABASE);
    expect(feeOnly).toHaveLength(0);
  });

  it("returns an empty list when no cards are owned", () => {
    const profile = baseProfile({ ownedCards: [] });
    expect(analyzeFeeRenewals(profile, CARD_DATABASE)).toHaveLength(0);
  });

  it("reports the full FeeAnalysis payload for fee-bearing cards", () => {
    const feeCard = CARD_DATABASE.find((c) => c.id === "chase-sapphire-reserve")!;
    expect(feeCard.annualFee).toBeGreaterThan(0);

    const profile = baseProfile({
      ownedCards: [owned(feeCard.id)],
    });

    const [analysis] = analyzeFeeRenewals(profile, CARD_DATABASE);
    expect(analysis).toBeDefined();
    expect(analysis!.cardId).toBe(feeCard.id);
    expect(analysis!.annualFee).toBe(feeCard.annualFee);
    expect(analysis!.renewalAction).toBeTruthy();
    expect(Array.isArray(analysis!.renewalNotes)).toBe(true);
  });
});
