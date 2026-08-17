import type { ProfileStats } from "@/lib/wards";
import type { RiotAccount, LeagueEntry } from "@/lib/riot";
import { formatRank, tierColor } from "@/lib/elo";
import { WardIcon } from "./WardIcon";

export function ProfileSummary({
  account,
  profile,
  soloRank,
}: {
  account: RiotAccount;
  profile: ProfileStats;
  soloRank: LeagueEntry | null;
}) {
  return (
    <div className="panel rounded-2xl p-5 sm:p-7 w-full">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
        <div className="float-slow shrink-0 mx-auto sm:mx-0">
          <WardIcon className="w-20 h-20" />
        </div>
        <div className="flex-1 text-center sm:text-left">
          <p className="text-sm text-muted">
            {account.gameName}#{account.tagLine}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl text-violet-bright text-shadow-pink">
            {profile.badge.title}
          </h2>
          <p className="text-sm text-foreground/80 mt-1 max-w-xl">{profile.badge.description}</p>
        </div>
        {soloRank ? (
          <div
            className="shrink-0 rounded-xl border px-4 py-2.5 text-center mx-auto sm:mx-0"
            style={{
              borderColor: `${tierColor(soloRank.tier)}66`,
              background: `${tierColor(soloRank.tier)}14`,
            }}
          >
            <div
              className="font-display text-base font-semibold whitespace-nowrap"
              style={{ color: tierColor(soloRank.tier) }}
            >
              {formatRank(soloRank.tier, soloRank.rank, soloRank.leaguePoints)}
            </div>
            <div className="text-[11px] text-muted mt-0.5">
              {soloRank.wins}V / {soloRank.losses}D ·{" "}
              {Math.round((soloRank.wins / (soloRank.wins + soloRank.losses)) * 100)}% WR
            </div>
          </div>
        ) : (
          <div className="shrink-0 rounded-xl border border-panel-border px-4 py-2.5 text-center text-xs text-muted mx-auto sm:mx-0">
            Non classé (solo/duo)
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
        <Stat label="Moyenne / game" value={profile.avgWards.toFixed(1)} />
        <Stat label="Meilleure game" value={String(profile.bestGameWards)} />
        <Stat label="Fois #1 acheteur" value={String(profile.timesTopBuyer)} />
        <Stat label="Games à 0 ward" value={String(profile.timesZeroWards)} />
      </div>

      {profile.timesCarriedVisionAlone > 0 && (
        <p className="text-xs text-pink-soft mt-4 text-center sm:text-left">
          Sur {profile.gamesAnalyzed} games analysées, t&apos;as été{" "}
          <span className="font-semibold">seul(e) à acheter des pink wards</span>{" "}
          {profile.timesCarriedVisionAlone} fois. Team de fantômes.
        </p>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-background-alt border border-panel-border px-3 py-3 text-center">
      <div className="font-display text-xl text-pink-soft">{value}</div>
      <div className="text-[11px] uppercase tracking-wide text-muted mt-0.5">{label}</div>
    </div>
  );
}
