import type { MatchWardStats, ProfileStats } from "@/lib/wards";
import type { PlayerRankInfo } from "@/lib/db";

export function StatTiles({
  profile,
  matches,
  rankInfo,
}: {
  profile: ProfileStats;
  matches: MatchWardStats[];
  rankInfo: PlayerRankInfo | null;
}) {
  const lastMatch = matches[0];
  const lastTeamTotal = lastMatch ? lastMatch.team.reduce((sum, t) => sum + t.wards, 0) : 0;

  const totalWards = matches.reduce((sum, m) => sum + m.playerWards, 0);
  const totalTeamAvgOthers = matches.reduce((sum, m) => sum + m.teamAvgOthers, 0);
  const ratio = totalTeamAvgOthers > 0 ? totalWards / totalTeamAvgOthers : null;

  const rankPercentile =
    rankInfo && rankInfo.total > 1
      ? Math.round(((rankInfo.total - rankInfo.rank) / (rankInfo.total - 1)) * 100)
      : null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full">
      <Tile
        hero
        label="Pink wards · dernière game"
        value={lastMatch ? String(lastMatch.playerWards) : "—"}
        unit={lastMatch ? `/ équipe : ${lastTeamTotal}` : undefined}
        sub={
          lastMatch
            ? `Rang ${lastMatch.teamRank}/${lastMatch.teamSize} dans l'équipe`
            : "Aucune game analysée"
        }
      />
      <Tile
        label={`Total sur ${profile.gamesAnalyzed} game${profile.gamesAnalyzed !== 1 ? "s" : ""}`}
        value={String(totalWards)}
        sub={`Moyenne : ${profile.avgWards.toFixed(1)} / game`}
      />
      <Tile
        label="Ratio vs. reste de l'équipe"
        value={ratio !== null ? `×${ratio.toFixed(1)}` : "∞"}
        sub={
          ratio !== null
            ? "Sur la moyenne des autres joueurs de l'équipe"
            : "Les coéquipiers sont à 0 partout"
        }
      />
      <Tile
        label="Classement maison"
        value={rankInfo ? `#${rankInfo.rank}` : "—"}
        unit={rankInfo ? `/ ${rankInfo.total}` : undefined}
        sub={
          rankPercentile !== null
            ? `Devant ${rankPercentile}% des joueurs tracés`
            : "Pas encore classé (min. 3 games)"
        }
      />
    </div>
  );
}

function Tile({
  label,
  value,
  unit,
  sub,
  hero = false,
}: {
  label: string;
  value: string;
  unit?: string;
  sub: string;
  hero?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl p-4 sm:p-5 border ${
        hero
          ? "border-pink/40 bg-gradient-to-br from-pink-dim/25 to-background-alt"
          : "panel"
      }`}
    >
      <div className="text-[11px] uppercase tracking-wide text-muted mb-2.5">{label}</div>
      <div className="font-display text-2xl sm:text-3xl text-foreground flex items-baseline gap-1.5">
        <span className="tabular-nums">{value}</span>
        {unit && <span className="text-xs font-sans font-medium text-muted">{unit}</span>}
      </div>
      <div className="text-xs text-muted mt-2">{sub}</div>
    </div>
  );
}
