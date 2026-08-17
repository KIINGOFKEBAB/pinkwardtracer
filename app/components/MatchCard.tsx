"use client";

import { useState } from "react";
import type { MatchWardStats } from "@/lib/wards";
import { formatDuration, timeAgo } from "@/lib/format";
import { WardIcon } from "./WardIcon";
import { WardTimeline } from "./WardTimeline";
import { Scoreboard } from "./Scoreboard";
import { QueueBadge } from "./QueueBadge";

export function MatchCard({
  match,
  platform,
  targetPuuid,
  ddragonVersion,
}: {
  match: MatchWardStats;
  platform: string;
  targetPuuid: string;
  ddragonVersion: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const maxWards = Math.max(1, ...match.team.map((t) => t.wards));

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
          <span className="text-sm text-muted">{match.championName}</span>
          <span className="text-sm text-muted">· {formatDuration(match.gameDuration)}</span>
        </div>
        <span className="text-xs text-muted">{timeAgo(match.gameCreation)}</span>
      </div>

      <div className="flex items-center gap-2 mb-3">
        <WardIcon className="w-6 h-6" glow={false} />
        <span className="font-display text-lg text-violet-bright">{match.playerWards}</span>
        <span className="text-sm text-muted">
          pink ward{match.playerWards !== 1 ? "s" : ""} achetée{match.playerWards !== 1 ? "s" : ""} ·
          rang {match.teamRank}/{match.teamSize} dans l&apos;équipe
        </span>
      </div>

      <div className="space-y-1.5 mb-3">
        {match.team.map((t) => (
          <div key={t.puuid} className="flex items-center gap-2">
            <span
              className={`w-28 sm:w-36 truncate text-xs ${
                t.isSearchedPlayer ? "text-pink-soft font-semibold" : "text-muted"
              }`}
              title={t.displayName}
            >
              {t.isSearchedPlayer ? "→ " : ""}
              {t.displayName}
            </span>
            <div className="flex-1 h-2.5 rounded-full bg-background-alt overflow-hidden">
              <div
                className={`h-full rounded-full ${t.isSearchedPlayer ? "bg-pink" : "bg-violet/50"}`}
                style={{ width: `${Math.max(4, (t.wards / maxWards) * 100)}%` }}
              />
            </div>
            <span
              className={`w-5 text-right text-xs tabular-nums ${
                t.isSearchedPlayer ? "text-pink-soft font-semibold" : "text-muted"
              }`}
            >
              {t.wards}
            </span>
          </div>
        ))}
      </div>

      <p className="text-sm text-foreground/90 italic border-t border-panel-border pt-2.5 mb-3">
        {match.quip}
      </p>

      <button
        onClick={() => setExpanded((v) => !v)}
        className="text-xs text-pink-soft hover:text-pink font-medium"
      >
        {expanded ? "Masquer le détail ▲" : "Voir le détail complet ▼"}
      </button>

      {expanded && (
        <div className="mt-4 flex flex-col gap-5">
          <div>
            <h4 className="font-display text-sm text-muted mb-2">Chronologie d&apos;achat des pink wards</h4>
            <WardTimeline
              platform={platform}
              matchId={match.matchId}
              puuid={targetPuuid}
              gameDuration={match.gameDuration}
            />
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
