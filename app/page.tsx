import Link from "next/link";
import { SearchForm } from "./components/SearchForm";
import { WardIcon } from "./components/WardIcon";
import { RecentSearches } from "./components/RecentSearches";
import { getRecentProfileSearches, getRecentSquadSearches } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [profiles, squads] = await Promise.all([
    getRecentProfileSearches(6),
    getRecentSquadSearches(4),
  ]);

  return (
    <main className="flex-1 flex flex-col items-center px-4 py-10 sm:py-16 gap-10">
      <header className="text-center max-w-2xl flex flex-col items-center gap-4">
        <WardIcon className="w-16 h-16" />
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-br from-pink-soft via-pink to-violet-bright text-shadow-pink">
          Pink Ward Tracer
        </h1>
        <p className="text-muted text-sm sm:text-base">
          Tape ton Riot ID et découvre qui, vraiment, achète les pink wards dans ton équipe.
          <br className="hidden sm:block" />
          Spoiler : c&apos;est probablement toi.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-sm">
          <Link
            href="/classement"
            className="text-pink-soft hover:text-pink underline underline-offset-4"
          >
            Voir le classement des joueurs déjà tracés →
          </Link>
          <Link
            href="/equipe"
            className="text-pink-soft hover:text-pink underline underline-offset-4"
          >
            Chercher une équipe complète →
          </Link>
        </div>
      </header>

      <SearchForm />

      <RecentSearches profiles={profiles} squads={squads} />

      <footer className="text-xs text-muted/70 mt-auto pt-10 text-center">
        Projet fan-made non affilié à Riot Games. League of Legends est une marque de Riot Games, Inc.
      </footer>
    </main>
  );
}
