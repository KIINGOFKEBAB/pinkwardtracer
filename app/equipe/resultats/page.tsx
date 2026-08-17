import Link from "next/link";
import type { Metadata } from "next";
import { getSquadProfile } from "@/lib/squad";
import { RiotApiError } from "@/lib/riot";
import { SquadMatchCard } from "@/app/components/SquadMatchCard";
import { WardIcon } from "@/app/components/WardIcon";
import { RefreshBar } from "@/app/components/RefreshBar";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Résultats équipe — Pink Ward Tracer",
};

interface SearchParams {
  platform?: string;
  j?: string | string[];
  refresh?: string;
}

export default async function EquipeResultatsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const platform = params.platform ?? "";
  const raw = params.j ? (Array.isArray(params.j) ? params.j : [params.j]) : [];
  const forceRefresh = params.refresh === "1";

  const refreshParams = new URLSearchParams();
  if (platform) refreshParams.set("platform", platform);
  for (const entry of raw) refreshParams.append("j", entry);
  refreshParams.set("refresh", "1");
  const refreshHref = `/equipe/resultats?${refreshParams.toString()}`;

  let error: string | null = null;
  let data: Awaited<ReturnType<typeof getSquadProfile>> | null = null;

  if (!platform || raw.length !== 5) {
    error = "Il faut une région et exactement 5 comptes pour lancer la recherche.";
  } else {
    const players = raw.map((entry) => {
      const idx = entry.indexOf("#");
      return { gameName: entry.slice(0, idx), tagLine: entry.slice(idx + 1) };
    });
    try {
      data = await getSquadProfile(platform, players, forceRefresh);
    } catch (err) {
      error = err instanceof RiotApiError ? err.message : "Une erreur inattendue est survenue.";
    }
  }

  return (
    <main className="flex-1 flex flex-col items-center px-4 py-10 sm:py-16 gap-8">
      <header className="text-center max-w-2xl flex flex-col items-center gap-4">
        <Link href="/equipe" className="float-slow">
          <WardIcon className="w-14 h-14" />
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <Link href="/equipe" className="text-pink-soft hover:text-pink underline underline-offset-4">
            ← Autre équipe
          </Link>
          <Link href="/" className="text-pink-soft hover:text-pink underline underline-offset-4">
            Recherche solo
          </Link>
        </div>
      </header>

      {error && (
        <div className="panel border-rose-500/50 rounded-xl px-4 py-3 max-w-2xl w-full text-rose-300 text-sm text-center">
          {error}
        </div>
      )}

      {data && (
        <section className="w-full max-w-3xl flex flex-col gap-6">
          <RefreshBar fetchedAt={data.cachedAt} fromCache={data.fromCache} refreshHref={refreshHref} />

          <div className="panel rounded-2xl p-5 sm:p-7 w-full">
            <h2 className="font-display text-2xl sm:text-3xl text-violet-bright text-shadow-pink text-center">
              {data.profile.gamesFoundTogether} game
              {data.profile.gamesFoundTogether !== 1 ? "s" : ""} jouée
              {data.profile.gamesFoundTogether !== 1 ? "s" : ""} ensemble
            </h2>
            <p className="text-xs text-muted text-center mt-1">
              (sur les {data.profile.gamesSearchedPerPlayer} dernières games de chaque joueur)
            </p>

            <div className="grid grid-cols-2 gap-3 mt-6 max-w-sm mx-auto">
              <div className="rounded-xl bg-background-alt border border-panel-border px-3 py-3 text-center">
                <div className="font-display text-2xl text-pink-soft">
                  {data.profile.avgSquadWardsPerGame.toFixed(1)}
                </div>
                <div className="text-[11px] uppercase tracking-wide text-muted mt-0.5">
                  Pink wards à 5 / game
                </div>
              </div>
              <div className="rounded-xl bg-background-alt border border-panel-border px-3 py-3 text-center">
                <div className="font-display text-2xl text-pink-soft">
                  {data.profile.avgSquadVisionScorePerGame.toFixed(0)}
                </div>
                <div className="text-[11px] uppercase tracking-wide text-muted mt-0.5">
                  Score de vision à 5 / game
                </div>
              </div>
            </div>

            <div className="mt-6">
              <h3 className="font-display text-sm text-muted mb-2 text-center">
                Classement interne de la squad
              </h3>
              <div className="space-y-1.5 max-w-md mx-auto">
                {data.profile.playerAverages.map((p, i) => (
                  <div key={p.puuid} className="flex items-center gap-2 text-sm">
                    <span className="w-5 text-muted tabular-nums">{i + 1}</span>
                    <span
                      className={
                        i === 0
                          ? "text-pink-soft font-semibold"
                          : i === data.profile.playerAverages.length - 1
                            ? "text-muted"
                            : "text-foreground"
                      }
                    >
                      {p.displayName}
                    </span>
                    <span className="flex-1 border-b border-dotted border-panel-border translate-y-1" />
                    <span className="text-muted tabular-nums">{p.avgWards.toFixed(1)} moy.</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <h3 className="font-display text-lg text-muted px-1">Détail des games ensemble</h3>
            {data.matches.map((m) => (
              <SquadMatchCard key={m.matchId} match={m} platform={platform} ddragonVersion={data.ddragonVersion} />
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
