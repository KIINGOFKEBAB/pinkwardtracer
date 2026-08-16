"use client";

import { useState } from "react";
import type { ScoreboardParticipant } from "@/lib/wards";
import { championIconUrl, itemIconUrl, summonerSpellIconUrl, RUNE_TREE_NAMES } from "@/lib/ddragon";

export function Scoreboard({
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
                className={`border-t border-panel-border ${p.isHighlighted ? "bg-pink-dim/20" : ""}`}
              >
                <td className="py-1.5 px-1">
                  <div className="flex items-center gap-1.5">
                    <ChampionAvatar championName={p.championName} ddragonVersion={ddragonVersion} />
                    <div className="flex flex-col leading-tight">
                      <span
                        className={`truncate max-w-[110px] ${
                          p.isHighlighted ? "text-pink-soft font-semibold" : "text-foreground"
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
    return <div className="w-6 h-6 rounded-full bg-background-alt border border-panel-border shrink-0" />;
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
