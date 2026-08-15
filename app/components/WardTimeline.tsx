"use client";

import { useEffect, useState } from "react";
import { WardIcon } from "./WardIcon";

interface WardPurchase {
  minute: number;
  timestamp: number;
}

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ok"; purchases: WardPurchase[] };

export function WardTimeline({
  platform,
  matchId,
  puuid,
  gameDuration,
}: {
  platform: string;
  matchId: string;
  puuid: string;
  gameDuration: number;
}) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/ward-purchases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ platform, matchId, puuid }),
    })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Erreur inconnue");
        return json.purchases as WardPurchase[];
      })
      .then((purchases) => {
        if (!cancelled) setState({ status: "ok", purchases });
      })
      .catch((err: Error) => {
        if (!cancelled) setState({ status: "error", message: err.message });
      });
    return () => {
      cancelled = true;
    };
  }, [platform, matchId, puuid]);

  if (state.status === "loading") {
    return <div className="text-sm text-muted py-3 text-center">Chargement de la timeline...</div>;
  }

  if (state.status === "error") {
    return <div className="text-sm text-rose-300 text-center py-3">{state.message}</div>;
  }

  if (state.purchases.length === 0) {
    return (
      <div className="text-sm text-muted text-center py-3">
        Aucune pink ward achetée cette game. Vraiment aucune.
      </div>
    );
  }

  const durationMin = Math.max(1, gameDuration / 60);
  const gaps = state.purchases.slice(1).map((p, i) => p.minute - state.purchases[i].minute);
  const avgGap = gaps.length > 0 ? gaps.reduce((a, b) => a + b, 0) / gaps.length : null;

  return (
    <div>
      <div className="relative h-10 mt-2">
        <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1 rounded-full bg-background-alt" />
        {state.purchases.map((p, i) => (
          <div
            key={i}
            title={`Pink ward achetée à ${p.minute} min`}
            className="ward-glow absolute top-1/2 -translate-y-1/2 -translate-x-1/2"
            style={{ left: `${Math.min(100, (p.minute / durationMin) * 100)}%` }}
          >
            <WardIcon className="w-5 h-5" />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-muted mt-1">
        <span>0 min</span>
        <span>{Math.round(durationMin)} min</span>
      </div>
      <p className="text-xs text-muted text-center mt-2">
        {state.purchases.length} pink ward{state.purchases.length !== 1 ? "s" : ""} achetée
        {state.purchases.length !== 1 ? "s" : ""}
        {avgGap !== null && ` · une toutes les ~${avgGap.toFixed(0)} min en moyenne`}
      </p>
    </div>
  );
}
