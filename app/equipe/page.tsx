import Link from "next/link";
import type { Metadata } from "next";
import { SquadSearchForm } from "../components/SquadSearchForm";
import { WardIcon } from "../components/WardIcon";
import { RecentSearches } from "../components/RecentSearches";
import { getRecentSquadSearches } from "@/lib/db";

export const metadata: Metadata = {
  title: "Chercher une équipe — Pink Ward Tracer",
};

export const dynamic = "force-dynamic";

export default async function EquipePage() {
  const squads = await getRecentSquadSearches(6);

  return (
    <main className="flex-1 flex flex-col items-center px-4 py-10 sm:py-16 gap-10">
      <header className="text-center max-w-2xl flex flex-col items-center gap-4">
        <WardIcon className="w-16 h-16" />
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-br from-pink-soft via-pink to-violet-bright text-shadow-pink">
          Traque ton squad
        </h1>
        <p className="text-muted text-sm sm:text-base max-w-lg">
          Rentre les 5 comptes de ton équipe habituelle. On cherche toutes les games où vous
          étiez tous les 5 dans la même équipe, et on désigne le/la meilleur(e) et le/la
          pire wardeur(se) à chaque game.
        </p>
        <Link href="/" className="text-sm text-pink-soft hover:text-pink underline underline-offset-4">
          ← Recherche solo
        </Link>
      </header>

      <SquadSearchForm />

      <RecentSearches profiles={[]} squads={squads} />

      <footer className="text-xs text-muted/70 mt-auto pt-10 text-center">
        Projet fan-made non affilié à Riot Games. League of Legends est une marque de Riot Games, Inc.
      </footer>
    </main>
  );
}
