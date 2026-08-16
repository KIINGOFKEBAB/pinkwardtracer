import type { Metadata } from "next";
import Link from "next/link";
import { lookupPlayer } from "@/lib/lookup";
import { RiotApiError } from "@/lib/riot";
import { ProfileSummary } from "@/app/components/ProfileSummary";
import { MatchCard } from "@/app/components/MatchCard";
import { SearchForm } from "@/app/components/SearchForm";
import { WardIcon } from "@/app/components/WardIcon";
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

export default async function ProfilPage({ params }: { params: Promise<RouteParams> }) {
  const raw = await params;
  const platform = raw.platform;
  const gameName = decodeURIComponent(raw.gameName);
  const tagLine = decodeURIComponent(raw.tagLine);

  let error: string | null = null;
  let data: Awaited<ReturnType<typeof lookupPlayer>> | null = null;

  try {
    data = await lookupPlayer(gameName, tagLine, platform);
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
          <ProfileSummary account={data.account} profile={data.profile} soloRank={data.soloRank} />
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
