"use client";

import { useMemo, useState } from "react";
import {
  Badge,
  EmptyState,
  PageHeader,
  Panel,
  VerifiedAt,
} from "@/components/ui";
import { useArsenalStore } from "@/lib/store";
import { simulateWallet } from "@/lib/engines/simulator";
import type { Card } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

interface Candidate {
  card: Card;
  incrementalNet: number;
  feeDelta: number;
}

export default function DiscoverPage() {
  const profile = useArsenalStore((s) => s.profile);
  const catalog = useArsenalStore((s) => s.catalog);
  const toggleOwnedCard = useArsenalStore((s) => s.toggleOwnedCard);
  const [noFeeOnly, setNoFeeOnly] = useState(profile.feeTolerance === "none");
  const [travel, setTravel] = useState(
    profile.goals.some((g) =>
      ["travel_rewards", "flights", "hotels", "premium_travel"].includes(g)
    )
  );
  const [simple, setSimple] = useState(profile.desiredComplexity === "simple");

  const results = useMemo<Candidate[]>(() => {
    const owned = new Set(profile.ownedCards.map((o) => o.cardId));
    return catalog
      .filter((c) => c.active && !owned.has(c.id))
      .filter((c) => (noFeeOnly ? c.annualFee === 0 : true))
      .filter((c) =>
        travel
          ? c.hasAirlineBenefits ||
            c.hasHotelBenefits ||
            c.tags.includes("travel") ||
            c.tags.includes("premium_travel")
          : true
      )
      .filter((c) => (simple ? c.complexity !== "advanced" : true))
      .map((card) => {
        const diff = simulateWallet(profile, catalog, {
          addCardIds: [card.id],
        });
        return {
          card,
          incrementalNet: diff.incrementalNet,
          feeDelta: diff.feeDelta,
        };
      })
      .sort((a, b) => b.incrementalNet - a.incrementalNet);
  }, [catalog, profile, noFeeOnly, travel, simple]);

  return (
    <div>
      <PageHeader
        eyebrow="Discover"
        title="Personalized catalog"
        description="Ranked by how much each card would actually add to your current wallet, not just advertised value."
      />

      <Panel className="mb-6 animate-rise" title="Filters">
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2 text-bone-muted">
            <input
              type="checkbox"
              checked={noFeeOnly}
              onChange={(e) => setNoFeeOnly(e.target.checked)}
            />
            No annual fee
          </label>
          <label className="flex items-center gap-2 text-bone-muted">
            <input
              type="checkbox"
              checked={travel}
              onChange={(e) => setTravel(e.target.checked)}
            />
            Travel tilt
          </label>
          <label className="flex items-center gap-2 text-bone-muted">
            <input
              type="checkbox"
              checked={simple}
              onChange={(e) => setSimple(e.target.checked)}
            />
            Hide advanced complexity
          </label>
        </div>
      </Panel>

      {results.length === 0 ? (
        <EmptyState
          title="No matches"
          description="Relax filters or remove cards you already own from consideration."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 animate-rise">
          {results.map((r) => (
            <CardTile
              key={r.card.id}
              candidate={r}
              onAdd={() => toggleOwnedCard(r.card.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function CardTile({
  candidate,
  onAdd,
}: {
  candidate: Candidate;
  onAdd: () => void;
}) {
  const { card, incrementalNet, feeDelta } = candidate;
  const worthIt = incrementalNet > 0;
  return (
    <Panel>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-bone">
            {card.issuer} {card.cardName}
          </h3>
          <VerifiedAt date={card.lastVerifiedAt} />
        </div>
        <Badge tone={card.annualFee === 0 ? "signal" : "default"}>
          {card.annualFee === 0 ? "No fee" : formatCurrency(card.annualFee)}
        </Badge>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <Badge tone={worthIt ? "signal" : "amber"}>
          {worthIt ? "+" : ""}
          {formatCurrency(incrementalNet)}/yr if added
        </Badge>
        {feeDelta !== 0 && (
          <span className="text-xs text-bone-dim">
            ({feeDelta > 0 ? "+" : ""}
            {formatCurrency(feeDelta)} in fees)
          </span>
        )}
      </div>

      {card.welcomeOffer && (
        <p className="mt-3 text-sm text-bone-muted">
          {card.welcomeOffer.description}{" "}
          <span className="text-signal">
            (~{formatCurrency(card.welcomeOffer.estimatedValue)} est.,
            not counted in the number above)
          </span>
        </p>
      )}
      <p className="mt-2 text-xs text-bone-dim capitalize">
        {card.complexity} · {card.rewardProgram}
      </p>

      <button
        type="button"
        onClick={onAdd}
        className="mt-4 w-full rounded-lg border border-white/10 py-2 text-sm text-bone-muted transition hover:border-white/30 hover:text-bone"
      >
        Add to my wallet
      </button>
    </Panel>
  );
}
