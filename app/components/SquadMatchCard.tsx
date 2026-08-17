"use client";

import { useState } from "react";
import type { SquadMatchStats } from "@/lib/squad";
import { formatDuration, timeAgo } from "@/lib/format";
import { WardIcon } from "./WardIcon";
import { WardTimeline } from "./WardTimeline";
import { Scoreboard } from "./Scoreboard";
import { QueueBadge } from "./QueueBadge";

export function SquadMatchCard({
  match,
  platform,
  ddragonVersion,
}: {
  match: SquadMatchStats;
  platform: string;
  ddragonVersion: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const maxWards = Math.max(1, ...match.players.map((p) => p.controlWardsBought));

  const blueTeam = match.participants.filter((p) => p.teamId === 100);
  const redTeam = match.participants.filter((p) => p.teamId === 200);

  return (
    <div
      className={`panel rounded-2xl p-4 sm:p-5 border-l-4 ${
        match.win ? "border-l-emerald-400" : "border-l-rose-500"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span
            className={`text-xs font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full ${
              match.win ? "bg-emerald-400/15 text-emerald-300" : "bg-rose-500/15 text-rose-300"
            }`}
          >
            {match.win ? "Victoire" : "Défaite"}
          </span>
          <QueueBadge queueId={match.queueId} gameMode={match.gameMode} />
          <span className="text-sm text-muted">· {formatDuration(match.gameDuration)}</span>
        </div>
        <span className="text-xs text-muted">{timeAgo(match.gameCreation)}</span>
      </div>

      <div className="flex items-center gap-2 mb-3 text-sm text-muted">
        <WardIcon className="w-5 h-5" glow={false} />
        <span className="text-violet-bright font-display text-base">{match.teamTotalWards}</span>
        pink wards à 5 · <span className="text-foreground">{match.teamTotalVisionScore}</span>{" "}
        score de vision cumulé
      </div>

      <div className="space-y-1.5 mb-3">
        {match.players.map((p) => (
          <div key={p.puuid} className="flex items-center gap-2">
            <span
              className={`w-32 sm:w-40 truncate text-xs ${
                p.isBestWarder ? "text-pink-soft font-semibold" : p.isWorstWarder ? "text-muted" : "text-foreground"
              }`}
              title={p.displayName}
            >
              {p.displayName}
              <span className="text-muted"> · {p.championName}</span>
            </span>
            <div className="flex-1 h-2.5 rounded-full bg-background-alt overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  p.isBestWarder ? "bg-pink" : p.isWorstWarder ? "bg-rose-500/40" : "bg-violet/50"
                }`}
                style={{ width: `${Math.max(4, (p.controlWardsBought / maxWards) * 100)}%` }}
              />
            </div>
            <span className="w-5 text-right text-xs tabular-nums text-foreground">
              {p.controlWardsBought}
            </span>
            <span className="w-16 text-right text-[10px] text-muted tabular-nums">
              {p.kills}/{p.deaths}/{p.assists}
            </span>
            {p.isBestWarder && (
              <span className="text-[10px] uppercase tracking-wide text-pink-soft shrink-0">
                Meilleur(e) wardeur(se)
              </span>
            )}
            {p.isWorstWarder && (
              <span className="text-[10px] uppercase tracking-wide text-muted shrink-0">
                Pire wardeur(se)
              </span>
            )}
          </div>
        ))}
      </div>

      <button
        onClick={() => setExpanded((v) => !v)}
        className="text-xs text-pink-soft hover:text-pink font-medium"
      >
        {expanded ? "Masquer le détail ▲" : "Voir le détail complet ▼"}
      </button>

      {expanded && (
        <div className="mt-4 flex flex-col gap-5">
          <div>
            <h4 className="font-display text-sm text-muted mb-2">
              Chronologie d&apos;achat des pink wards (les 5 de la squad)
            </h4>
            <div className="grid sm:grid-cols-2 gap-3">
              {match.players.map((p) => (
                <div key={p.puuid} className="rounded-xl bg-background-alt border border-panel-border p-2.5">
                  <p className="text-xs text-muted mb-1 truncate" title={p.displayName}>
                    {p.displayName}
                  </p>
                  <WardTimeline
                    platform={platform}
                    matchId={match.matchId}
                    puuid={p.puuid}
                    gameDuration={match.gameDuration}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <Scoreboard title="Équipe bleue" participants={blueTeam} ddragonVersion={ddragonVersion} />
            <Scoreboard title="Équipe rouge" participants={redTeam} ddragonVersion={ddragonVersion} />
          </div>
        </div>
      )}
    </div>
  );
}
