import { describe, expect, it } from "vitest";
import { CARD_DATABASE } from "../../cards/database";
import type { UserProfile } from "../../types";
import { emptySpending } from "../spending";
import { analyzeCardFees } from "../fees";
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

function feeCard(annualFee: number) {
  return { ...CARD_DATABASE[0], annualFee, credits: [], benefits: [], welcomeOffer: null };
}

describe("analyzeCardFees renewal action", () => {
  const profile = baseProfile({ spending: emptySpending() });

  it.each([
    [0, "keep"],
    [95, "compare_alternatives"],
    [550, "investigate_downgrade"],
  ])("with a $%i fee and no usage recommends %s", (fee, action) => {
    const analysis = analyzeCardFees(profile, feeCard(fee));
    expect(analysis.ongoing.netValue).toBe(0 - fee);
    expect(analysis.renewalAction).toBe(action);
  });
});
