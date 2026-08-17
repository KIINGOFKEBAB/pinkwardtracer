"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PLATFORMS, type PlatformValue } from "@/lib/regions";

export interface SearchValues {
  gameName: string;
  tagLine: string;
  platform: PlatformValue;
}

export function SearchForm({ defaultValues }: { defaultValues?: SearchValues }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [gameName, setGameName] = useState(defaultValues?.gameName ?? "");
  const [tagLine, setTagLine] = useState(defaultValues?.tagLine ?? "");
  const [platform, setPlatform] = useState<PlatformValue>(defaultValues?.platform ?? "euw1");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const g = gameName.trim();
    const t = tagLine.trim().replace(/^#/, "");
    if (!g || !t) return;
    const url = `/profil/${platform}/${encodeURIComponent(g)}/${encodeURIComponent(t)}`;
    startTransition(() => {
      router.push(url);
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="panel rounded-2xl p-4 sm:p-6 flex flex-col sm:flex-row gap-3 items-stretch w-full max-w-2xl mx-auto shadow-[0_0_22px_-14px_rgba(255,47,176,0.25)]"
    >
      <div className="flex-1 flex rounded-xl overflow-hidden border border-panel-border bg-background-alt focus-within:border-pink transition-colors">
        <input
          value={gameName}
          onChange={(e) => setGameName(e.target.value)}
          placeholder="Pseudo"
          name="riotGameName"
          autoComplete="on"
          className="flex-1 min-w-0 bg-transparent px-4 py-3 text-foreground placeholder:text-muted outline-none"
        />
        <span className="flex items-center px-1 text-muted select-none">#</span>
        <input
          value={tagLine}
          onChange={(e) => setTagLine(e.target.value)}
          placeholder="TAG"
          name="riotTagLine"
          autoComplete="on"
          className="w-20 sm:w-24 bg-transparent px-2 py-3 text-foreground placeholder:text-muted outline-none"
        />
      </div>
      <select
        value={platform}
        onChange={(e) => setPlatform(e.target.value as PlatformValue)}
        className="rounded-xl border border-panel-border bg-background-alt px-3 py-3 text-foreground outline-none focus:border-pink transition-colors"
      >
        {PLATFORMS.map((p) => (
          <option key={p.value} value={p.value}>
            {p.label}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={isPending}
        className="rounded-xl bg-pink hover:bg-pink-soft disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 transition-colors shadow-[0_0_14px_-5px_rgba(255,47,176,0.4)]"
      >
        {isPending ? "Analyse..." : "Traquer"}
      </button>
    </form>
  );
}
