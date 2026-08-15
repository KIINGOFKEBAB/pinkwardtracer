"use client";

import { useState } from "react";
import Link from "next/link";
import { SearchForm, type SearchValues } from "./components/SearchForm";
import { MatchCard } from "./components/MatchCard";
import { ProfileSummary } from "./components/ProfileSummary";
import { WardIcon } from "./components/WardIcon";
import type { MatchWardStats, ProfileStats } from "@/lib/wards";
import type { RiotAccount, LeagueEntry } from "@/lib/riot";

interface LookupResponse {
  account: RiotAccount;
  matches: MatchWardStats[];
  profile: ProfileStats;
  soloRank: LeagueEntry | null;
  ddragonVersion: string;
}

export default function Home() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<LookupResponse | null>(null);
  const [platform, setPlatform] = useState<string>("euw1");

  async function handleSearch(values: SearchValues) {
    setLoading(true);
    setError(null);
    setData(null);
    setPlatform(values.platform);
    try {
      const res = await fetch("/api/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Une erreur est survenue.");
        return;
      }
      setData(json);
    } catch {
      setError("Impossible de contacter le serveur. Réessaie.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex-1 flex flex-col items-center px-4 py-10 sm:py-16 gap-10">
      <header className="text-center max-w-2xl flex flex-col items-center gap-4">
        <WardIcon className="w-16 h-16" />
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-br from-pink-soft via-pink to-gold-bright text-shadow-pink">
          Pink Ward Tracer
        </h1>
        <p className="text-muted text-sm sm:text-base">
          Tape ton Riot ID et découvre qui, vraiment, achète les pink wards dans ton équipe.
          <br className="hidden sm:block" />
          Spoiler : c&apos;est probablement toi.
        </p>
        <Link
          href="/classement"
          className="text-sm text-pink-soft hover:text-pink underline underline-offset-4"
        >
          Voir le classement des joueurs déjà tracés →
        </Link>
      </header>

      <SearchForm onSearch={handleSearch} loading={loading} />

      {error && (
        <div className="panel border-rose-500/50 rounded-xl px-4 py-3 max-w-2xl w-full text-rose-300 text-sm text-center">
          {error}
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center gap-3 text-muted">
          <WardIcon className="w-10 h-10" />
          <p className="text-sm">Analyse des dernières games en cours...</p>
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
