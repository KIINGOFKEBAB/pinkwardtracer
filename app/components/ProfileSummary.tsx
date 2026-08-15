import type { ProfileStats } from "@/lib/wards";
import type { RiotAccount } from "@/lib/riot";
import { WardIcon } from "./WardIcon";

export function ProfileSummary({
  account,
  profile,
}: {
  account: RiotAccount;
  profile: ProfileStats;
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
          <h2 className="font-display text-2xl sm:text-3xl text-gold-bright text-shadow-pink">
            {profile.badge.title}
          </h2>
          <p className="text-sm text-foreground/80 mt-1 max-w-xl">{profile.badge.description}</p>
        </div>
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
