import type { Metadata } from "next";
import Link from "next/link";
import { getPlayerProfile } from "@/lib/lookup";
import { RiotApiError } from "@/lib/riot";
import { getPlayerRank } from "@/lib/db";
import { ProfileSummary } from "@/app/components/ProfileSummary";
import { MatchCard } from "@/app/components/MatchCard";
import { SearchForm } from "@/app/components/SearchForm";
import { WardIcon } from "@/app/components/WardIcon";
import { StatTiles } from "@/app/components/StatTiles";
import { WardTrendChart } from "@/app/components/WardTrendChart";
import { LeaderboardPosition } from "@/app/components/LeaderboardPosition";
import { RefreshBar } from "@/app/components/RefreshBar";
import type { PlatformValue } from "@/lib/regions";

export const dynamic = "force-dynamic";

interface RouteParams {
  platform: string;
  gameName: string;
  tagLine: string;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { gameName, tagLine } = await params;
  return { title: `${decodeURIComponent(gameName)}#${decodeURIComponent(tagLine)} — Pink Ward Tracer` };
}

export default async function ProfilPage({
  params,
  searchParams,
}: {
  params: Promise<RouteParams>;
  searchParams: Promise<{ refresh?: string }>;
}) {
  const raw = await params;
  const platform = raw.platform;
  const gameName = decodeURIComponent(raw.gameName);
  const tagLine = decodeURIComponent(raw.tagLine);
  const forceRefresh = (await searchParams).refresh === "1";
  const refreshHref = `/profil/${raw.platform}/${raw.gameName}/${raw.tagLine}?refresh=1`;

  let error: string | null = null;
  let data: Awaited<ReturnType<typeof getPlayerProfile>> | null = null;
  let rankInfo: Awaited<ReturnType<typeof getPlayerRank>> = null;

  try {
    data = await getPlayerProfile(gameName, tagLine, platform, forceRefresh);
    rankInfo = await getPlayerRank(data.account.puuid);
  } catch (err) {
    error = err instanceof RiotApiError ? err.message : "Une erreur inattendue est survenue.";
  }

  return (
    <main className="flex-1 flex flex-col items-center px-4 py-10 sm:py-16 gap-8">
      <header className="text-center max-w-2xl flex flex-col items-center gap-4">
        <Link href="/" className="float-slow">
          <WardIcon className="w-14 h-14" />
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/" className="text-pink-soft hover:text-pink underline underline-offset-4">
            ← Nouvelle recherche
          </Link>
          <Link
            href="/classement"
            className="text-pink-soft hover:text-pink underline underline-offset-4"
          >
            Classement →
          </Link>
        </div>
      </header>

      <SearchForm
        defaultValues={{
          gameName,
          tagLine,
          platform: platform as PlatformValue,
        }}
      />

      {error && (
        <div className="panel border-rose-500/50 rounded-xl px-4 py-3 max-w-2xl w-full text-rose-300 text-sm text-center">
          {error}
        </div>
      )}

      {data && (
        <section className="w-full max-w-4xl flex flex-col gap-6">
          <RefreshBar fetchedAt={data.cachedAt} fromCache={data.fromCache} refreshHref={refreshHref} />

          <ProfileSummary account={data.account} profile={data.profile} soloRank={data.soloRank} />

          <StatTiles profile={data.profile} matches={data.matches} rankInfo={rankInfo} />

          <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
            <div className="panel rounded-2xl p-4 sm:p-5">
              <h3 className="font-display text-lg text-muted mb-1 px-1">
                Évolution sur {data.profile.gamesAnalyzed} games
              </h3>
              <WardTrendChart matches={data.matches} />
            </div>
            <div className="panel rounded-2xl p-4 sm:p-5">
              <h3 className="font-display text-lg text-muted mb-4 px-1">Classement maison</h3>
              <LeaderboardPosition rankInfo={rankInfo} currentPuuid={data.account.puuid} />
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="font-display text-lg text-muted px-1">Dernières games</h3>
            {data.matches.map((m) => (
              <MatchCard
                key={m.matchId}
                match={m}
                platform={platform}
                targetPuuid={data.account.puuid}
                ddragonVersion={data.ddragonVersion}
              />
            ))}
          </div>
        </section>
      )}

      <footer className="text-xs text-muted/70 mt-auto pt-10 text-center">
        Projet fan-made non affilié à Riot Games. League of Legends est une marque de Riot Games, Inc.
      </footer>
    </main>
  );
}
