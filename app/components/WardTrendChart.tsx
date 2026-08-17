"use client";

import { useState } from "react";
import type { MatchWardStats } from "@/lib/wards";
import { timeAgo } from "@/lib/format";

const W = 600;
const H = 220;
const PAD_L = 34;
const PAD_R = 14;
const PLOT_TOP = 16;
const PLOT_BOTTOM = 168;

export function WardTrendChart({ matches }: { matches: MatchWardStats[] }) {
  const [hovered, setHovered] = useState<number | null>(null);

  if (matches.length < 2) {
    return (
      <p className="text-sm text-muted py-6 text-center">
        Pas assez de games analysées pour tracer une tendance (minimum 2).
      </p>
    );
  }

  // La plus récente à droite : les matchs arrivent triés du plus récent au plus ancien.
  const games = [...matches].reverse();
  const n = games.length;

  const rawMax = Math.max(1, ...games.map((g) => g.playerWards), ...games.map((g) => g.teamAvgOthers));
  const yMax = Math.max(4, Math.ceil(rawMax * 1.25));

  const xAt = (i: number) => (n === 1 ? PAD_L : PAD_L + (i * (W - PAD_L - PAD_R)) / (n - 1));
  const yAt = (v: number) => PLOT_BOTTOM - (v / yMax) * (PLOT_BOTTOM - PLOT_TOP);

  const playerPoints = games.map((g, i) => [xAt(i), yAt(g.playerWards)] as const);
  const teamPoints = games.map((g, i) => [xAt(i), yAt(g.teamAvgOthers)] as const);

  const lastPlayer = games[n - 1];
  const active = hovered ?? n - 1;
  const activeGame = games[active];

  return (
    <div className="relative">
      <div className="flex items-center gap-4 text-xs text-muted mb-3">
        <Legend swatch="bg-chart-pink" label="Toi" />
        <Legend swatch="bg-chart-violet" label="Moyenne des coéquipiers" />
      </div>

      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={`Évolution des pink wards achetées sur les ${n} dernières games analysées : toi entre ${Math.min(...games.map((g) => g.playerWards))} et ${Math.max(...games.map((g) => g.playerWards))}, moyenne des coéquipiers entre ${Math.min(...games.map((g) => Math.round(g.teamAvgOthers)))} et ${Math.max(...games.map((g) => Math.round(g.teamAvgOthers)))}.`}>
          <line x1={PAD_L} y1={PLOT_TOP} x2={PAD_L} y2={PLOT_BOTTOM} stroke="var(--panel-border)" strokeWidth="1" />
          <line x1={PAD_L} y1={PLOT_BOTTOM} x2={W - PAD_R} y2={PLOT_BOTTOM} stroke="var(--panel-border)" strokeWidth="1" />
          {[0.5, 1].map((f) => (
            <line
              key={f}
              x1={PAD_L}
              y1={yAt(yMax * f)}
              x2={W - PAD_R}
              y2={yAt(yMax * f)}
              stroke="var(--panel-border)"
              strokeWidth="1"
              strokeDasharray="2 4"
              opacity="0.6"
            />
          ))}
          <text x={PAD_L - 6} y={PLOT_BOTTOM + 3} textAnchor="end" fontSize="9.5" fill="var(--muted)">0</text>
          <text x={PAD_L - 6} y={yAt(yMax) + 3} textAnchor="end" fontSize="9.5" fill="var(--muted)">{yMax}</text>

          {hovered !== null && (
            <line
              x1={xAt(hovered)}
              y1={PLOT_TOP}
              x2={xAt(hovered)}
              y2={PLOT_BOTTOM}
              stroke="var(--muted)"
              strokeWidth="1"
              strokeDasharray="2 3"
              opacity="0.5"
            />
          )}

          <polyline points={teamPoints.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--chart-violet)" strokeWidth="2" />
          <polyline points={playerPoints.map((p) => p.join(",")).join(" ")} fill="none" stroke="var(--chart-pink)" strokeWidth="2.5" />

          {teamPoints.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i === hovered ? 4 : 2.5} fill="var(--chart-violet)" />
          ))}
          {playerPoints.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i === hovered ? 5 : 3} fill="var(--chart-pink)" stroke="var(--background-alt)" strokeWidth={i === n - 1 ? 2 : 0} />
          ))}

          <text
            x={xAt(n - 1) - 8}
            y={yAt(lastPlayer.playerWards) - 8}
            textAnchor="end"
            fontFamily="var(--font-display)"
            fontSize="13"
            fill="var(--chart-pink)"
          >
            {lastPlayer.playerWards}
          </text>

          {/* Zones de survol invisibles, une colonne par game */}
          {games.map((_, i) => {
            const colStart = i === 0 ? PAD_L : (xAt(i - 1) + xAt(i)) / 2;
            const colEnd = i === n - 1 ? W - PAD_R : (xAt(i) + xAt(i + 1)) / 2;
            return (
              <rect
                key={i}
                x={colStart}
                y={PLOT_TOP}
                width={Math.max(1, colEnd - colStart)}
                height={PLOT_BOTTOM - PLOT_TOP}
                fill="transparent"
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(i)}
                onBlur={() => setHovered(null)}
                tabIndex={0}
                role="button"
                aria-label={`Game ${i + 1} sur ${n} : toi ${games[i].playerWards} wards, équipe ${games[i].teamAvgOthers.toFixed(1)} en moyenne`}
              />
            );
          })}
        </svg>

        <div
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-lg border border-panel-border bg-panel px-2.5 py-1.5 text-[11px] whitespace-nowrap shadow-lg transition-opacity"
          style={{
            left: `${(xAt(active) / W) * 100}%`,
            top: `${(yAt(Math.max(activeGame.playerWards, activeGame.teamAvgOthers)) / H) * 100 - 3}%`,
            opacity: hovered !== null ? 1 : 0,
          }}
        >
          <div className="text-foreground font-medium">{timeAgo(activeGame.gameCreation)}</div>
          <div className="text-chart-pink">Toi : {activeGame.playerWards}</div>
          <div className="text-chart-violet">Équipe : {activeGame.teamAvgOthers.toFixed(1)}</div>
        </div>
      </div>

      <div className="text-xs text-muted mt-2">
        Solo/duo classé — la game la plus récente à droite ({timeAgo(games[0].gameCreation)} → {timeAgo(games[n - 1].gameCreation)})
      </div>
    </div>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`w-2.5 h-2.5 rounded-sm ${swatch}`} />
      {label}
    </span>
  );
}
