"use client";

import { useState } from "react";
import type { MatchWardStats, ScoreboardParticipant } from "@/lib/wards";
import { championIconUrl, itemIconUrl, summonerSpellIconUrl, RUNE_TREE_NAMES } from "@/lib/ddragon";
import { formatDuration, timeAgo } from "@/lib/format";
import { WardIcon } from "./WardIcon";
import { WardTimeline } from "./WardTimeline";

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
          <span className="text-sm text-muted">{match.championName}</span>
          <span className="text-sm text-muted">· {formatDuration(match.gameDuration)}</span>
        </div>
        <span className="text-xs text-muted">{timeAgo(match.gameCreation)}</span>
      </div>

      <div className="flex items-center gap-2 mb-3">
        <WardIcon className="w-6 h-6" glow={false} />
        <span className="font-display text-lg text-gold-bright">{match.playerWards}</span>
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
                className={`h-full rounded-full ${t.isSearchedPlayer ? "bg-pink" : "bg-gold/50"}`}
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
            <Scoreboard
              title="Équipe bleue"
              participants={blueTeam}
              ddragonVersion={ddragonVersion}
            />
            <Scoreboard
              title="Équipe rouge"
              participants={redTeam}
              ddragonVersion={ddragonVersion}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function Scoreboard({
  title,
  participants,
  ddragonVersion,
}: {
  title: string;
  participants: ScoreboardParticipant[];
  ddragonVersion: string;
}) {
  return (
    <div>
      <h4 className="font-display text-sm text-muted mb-2">{title}</h4>
      <div className="overflow-x-auto -mx-1">
        <table className="w-full text-xs border-collapse min-w-[640px]">
          <thead>
            <tr className="text-muted text-[10px] uppercase tracking-wide">
              <th className="text-left font-normal py-1 px-1">Joueur</th>
              <th className="text-left font-normal py-1 px-1">Runes</th>
              <th className="text-right font-normal py-1 px-1">KDA</th>
              <th className="text-right font-normal py-1 px-1">CS</th>
              <th className="text-right font-normal py-1 px-1">Or</th>
              <th className="text-right font-normal py-1 px-1">Dégâts</th>
              <th className="text-right font-normal py-1 px-1">Vision</th>
              <th className="text-right font-normal py-1 px-1">Pink</th>
              <th className="text-left font-normal py-1 px-1">Items</th>
            </tr>
          </thead>
          <tbody>
            {participants.map((p) => (
              <tr
                key={p.puuid}
                className={`border-t border-panel-border ${
                  p.isSearchedPlayer ? "bg-pink-dim/20" : ""
                }`}
              >
                <td className="py-1.5 px-1">
                  <div className="flex items-center gap-1.5">
                    <ChampionAvatar
                      championName={p.championName}
                      ddragonVersion={ddragonVersion}
                    />
                    <div className="flex flex-col leading-tight">
                      <span
                        className={`truncate max-w-[110px] ${
                          p.isSearchedPlayer ? "text-pink-soft font-semibold" : "text-foreground"
                        }`}
                        title={p.displayName}
                      >
                        {p.displayName}
                      </span>
                      <span className="text-muted text-[10px]">{p.championName}</span>
                    </div>
                    <div className="flex flex-col gap-0.5 ml-1">
                      <SpellIcon spellId={p.summoner1Id} ddragonVersion={ddragonVersion} />
                      <SpellIcon spellId={p.summoner2Id} ddragonVersion={ddragonVersion} />
                    </div>
                  </div>
                </td>
                <td className="py-1.5 px-1 text-muted whitespace-nowrap">
                  {p.primaryRuneTree ? RUNE_TREE_NAMES[p.primaryRuneTree] ?? "—" : "—"}
                </td>
                <td className="py-1.5 px-1 text-right tabular-nums whitespace-nowrap">
                  {p.kills}/{p.deaths}/{p.assists}
                </td>
                <td className="py-1.5 px-1 text-right tabular-nums">{p.cs}</td>
                <td className="py-1.5 px-1 text-right tabular-nums">{p.goldEarned.toLocaleString("fr-FR")}</td>
                <td className="py-1.5 px-1 text-right tabular-nums">
                  {p.damageDealtToChampions.toLocaleString("fr-FR")}
                </td>
                <td className="py-1.5 px-1 text-right tabular-nums">{p.visionScore}</td>
                <td className="py-1.5 px-1 text-right tabular-nums text-pink-soft font-semibold">
                  {p.controlWardsBought}
                </td>
                <td className="py-1.5 px-1">
                  <div className="flex gap-0.5">
                    {p.items.map((itemId, i) => (
                      <ItemIcon key={i} itemId={itemId} ddragonVersion={ddragonVersion} />
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ChampionAvatar({
  championName,
  ddragonVersion,
}: {
  championName: string;
  ddragonVersion: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="w-6 h-6 rounded-full bg-background-alt border border-panel-border shrink-0" />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={championIconUrl(ddragonVersion, championName)}
      alt={championName}
      className="w-6 h-6 rounded-full border border-panel-border shrink-0"
      onError={() => setFailed(true)}
    />
  );
}

function SpellIcon({ spellId, ddragonVersion }: { spellId: number; ddragonVersion: string }) {
  const [failed, setFailed] = useState(false);
  const url = summonerSpellIconUrl(ddragonVersion, spellId);
  if (!url || failed) {
    return <div className="w-3.5 h-3.5 rounded-sm bg-background-alt border border-panel-border" />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt=""
      className="w-3.5 h-3.5 rounded-sm border border-panel-border"
      onError={() => setFailed(true)}
    />
  );
}

function ItemIcon({ itemId, ddragonVersion }: { itemId: number; ddragonVersion: string }) {
  const [failed, setFailed] = useState(false);
  const url = itemIconUrl(ddragonVersion, itemId);
  if (!url || failed) {
    return <div className="w-5 h-5 rounded-sm bg-background-alt border border-panel-border/60" />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt=""
      className="w-5 h-5 rounded-sm border border-panel-border"
      onError={() => setFailed(true)}
    />
  );
}
