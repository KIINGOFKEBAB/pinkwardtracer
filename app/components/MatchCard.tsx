import type { MatchWardStats } from "@/lib/wards";
import { WardIcon } from "./WardIcon";

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function timeAgo(timestampMs: number): string {
  const days = Math.floor((Date.now() - timestampMs) / (1000 * 60 * 60 * 24));
  if (days <= 0) return "aujourd'hui";
  if (days === 1) return "hier";
  if (days < 30) return `il y a ${days}j`;
  const months = Math.floor(days / 30);
  return `il y a ${months} mois`;
}

export function MatchCard({ match }: { match: MatchWardStats }) {
  const maxWards = Math.max(1, ...match.team.map((t) => t.wards));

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

      <p className="text-sm text-foreground/90 italic border-t border-panel-border pt-2.5">
        {match.quip}
      </p>
    </div>
  );
}
