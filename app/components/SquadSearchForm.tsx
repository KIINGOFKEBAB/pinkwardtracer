"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PLATFORMS, type PlatformValue } from "@/lib/regions";

interface PlayerField {
  gameName: string;
  tagLine: string;
}

const EMPTY_PLAYERS: PlayerField[] = Array.from({ length: 5 }, () => ({
  gameName: "",
  tagLine: "",
}));

export function SquadSearchForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [players, setPlayers] = useState<PlayerField[]>(EMPTY_PLAYERS);
  const [platform, setPlatform] = useState<PlatformValue>("euw1");

  function updatePlayer(index: number, field: keyof PlayerField, value: string) {
    setPlayers((prev) => prev.map((p, i) => (i === index ? { ...p, [field]: value } : p)));
  }

  const allFilled = players.every((p) => p.gameName.trim() && p.tagLine.trim());

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!allFilled) return;
    const params = new URLSearchParams();
    params.set("platform", platform);
    for (const p of players) {
      params.append("j", `${p.gameName.trim()}#${p.tagLine.trim().replace(/^#/, "")}`);
    }
    startTransition(() => {
      router.push(`/equipe/resultats?${params.toString()}`);
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="panel rounded-2xl p-4 sm:p-6 flex flex-col gap-3 w-full max-w-xl mx-auto shadow-[0_0_22px_-14px_rgba(255,47,176,0.25)]"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs uppercase tracking-wide text-muted">Les 5 comptes</span>
        <select
          value={platform}
          onChange={(e) => setPlatform(e.target.value as PlatformValue)}
          className="rounded-lg border border-panel-border bg-background-alt px-2 py-1.5 text-sm text-foreground outline-none focus:border-pink transition-colors"
        >
          {PLATFORMS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      {players.map((p, i) => (
        <div
          key={i}
          className="flex rounded-xl overflow-hidden border border-panel-border bg-background-alt focus-within:border-pink transition-colors"
        >
          <span className="flex items-center pl-3 pr-1 text-muted text-sm select-none w-6">
            {i + 1}
          </span>
          <input
            value={p.gameName}
            onChange={(e) => updatePlayer(i, "gameName", e.target.value)}
            placeholder="Pseudo"
            name="squadGameName"
            autoComplete="on"
            className="flex-1 min-w-0 bg-transparent px-2 py-2.5 text-foreground placeholder:text-muted outline-none"
          />
          <span className="flex items-center px-1 text-muted select-none">#</span>
          <input
            value={p.tagLine}
            onChange={(e) => updatePlayer(i, "tagLine", e.target.value)}
            placeholder="TAG"
            name="squadTagLine"
            autoComplete="on"
            className="w-20 sm:w-24 bg-transparent px-2 py-2.5 text-foreground placeholder:text-muted outline-none"
          />
        </div>
      ))}

      <button
        type="submit"
        disabled={isPending || !allFilled}
        className="mt-1 rounded-xl bg-pink hover:bg-pink-soft disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 transition-colors shadow-[0_0_14px_-5px_rgba(255,47,176,0.4)]"
      >
        {isPending ? "Analyse..." : "Traquer l'équipe"}
      </button>
    </form>
  );
}
