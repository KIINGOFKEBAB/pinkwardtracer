import Link from "next/link";
import type { Metadata } from "next";
import { getLeaderboard, getPlayerCount } from "@/lib/db";
import { formatRank, tierColor } from "@/lib/elo";
import { timeAgo } from "@/lib/format";
import { WardIcon } from "../components/WardIcon";

export const metadata: Metadata = {
  title: "Classement — Pink Ward Tracer",
};

export const dynamic = "force-dynamic";

export default async function ClassementPage() {
  const [players, totalPlayers] = await Promise.all([getLeaderboard(50), getPlayerCount()]);

  return (
    <main className="flex-1 flex flex-col items-center px-4 py-10 sm:py-16 gap-8">
      <header className="text-center max-w-2xl flex flex-col items-center gap-3">
        <WardIcon className="w-14 h-14" />
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-br from-pink-soft via-pink to-violet-bright text-shadow-pink">
          Classement Pink Ward
        </h1>
        <p className="text-muted text-sm">
          {totalPlayers > 0
            ? `${totalPlayers} joueur${totalPlayers > 1 ? "s" : ""} déjà tracé${totalPlayers > 1 ? "s" : ""} sur le site, classé${totalPlayers > 1 ? "s" : ""} par moyenne de pink wards achetées.`
            : "Aucun joueur tracé pour l'instant."}
          <br />
          Pas un vrai classement mondial (Riot n&apos;expose pas ça) — juste tout le monde
          qui est passé sur le site. Cherche ton pseudo pour y entrer.
        </p>
        <Link href="/" className="text-sm text-pink-soft hover:text-pink underline underline-offset-4">
          ← Retour à la recherche
        </Link>
      </header>

      {players.length === 0 ? (
        <p className="text-muted text-sm">
          Le classement est vide pour l&apos;instant (il faut au moins 3 games analysées par
          joueur pour apparaître). Lance une recherche pour être le/la premier(e) !
        </p>
      ) : (
        <div className="panel rounded-2xl w-full max-w-3xl overflow-x-auto">
          <table className="w-full text-sm border-collapse min-w-[560px]">
            <thead>
              <tr className="text-muted text-xs uppercase tracking-wide">
                <th className="text-left font-normal py-3 px-3">#</th>
                <th className="text-left font-normal py-3 px-3">Joueur</th>
                <th className="text-left font-normal py-3 px-3">Titre</th>
                <th className="text-left font-normal py-3 px-3">Elo</th>
                <th className="text-right font-normal py-3 px-3">Moy. wards</th>
                <th className="text-right font-normal py-3 px-3">Games</th>
                <th className="text-right font-normal py-3 px-3">Mis à jour</th>
              </tr>
            </thead>
            <tbody>
              {players.map((p, i) => (
                <tr key={p.puuid} className="border-t border-panel-border">
                  <td className="py-2.5 px-3 text-muted tabular-nums">{i + 1}</td>
                  <td className="py-2.5 px-3">
                    <Link
                      href={`/profil/${p.platform}/${encodeURIComponent(p.gameName)}/${encodeURIComponent(p.tagLine)}`}
                      className="hover:text-pink-soft"
                    >
                      <span className="font-medium">{p.gameName}</span>
                      <span className="text-muted">#{p.tagLine}</span>
                    </Link>
                    <span className="text-muted text-xs ml-1.5 uppercase">{p.platform}</span>
                  </td>
                  <td className="py-2.5 px-3 text-violet-bright">{p.badgeTitle}</td>
                  <td className="py-2.5 px-3">
                    {p.soloTier && p.soloRank && p.soloLP !== null ? (
                      <span style={{ color: tierColor(p.soloTier) }}>
                        {formatRank(p.soloTier, p.soloRank, p.soloLP)}
                      </span>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-pink-soft font-semibold">
                    {p.avgWards.toFixed(1)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-muted">{p.gamesAnalyzed}</td>
                  <td className="py-2.5 px-3 text-right text-muted text-xs">{timeAgo(p.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <footer className="text-xs text-muted/70 mt-auto pt-10 text-center">
        Projet fan-made non affilié à Riot Games. League of Legends est une marque de Riot Games, Inc.
      </footer>
    </main>
  );
}
