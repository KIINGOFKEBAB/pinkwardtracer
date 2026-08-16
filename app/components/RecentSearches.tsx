import Link from "next/link";
import type { RecentProfileSearch, RecentSquadSearch } from "@/lib/db";

function squadHref(platform: string, labels: string[]): string {
  const params = new URLSearchParams();
  params.set("platform", platform);
  for (const label of labels) params.append("j", label);
  return `/equipe/resultats?${params.toString()}`;
}

export function RecentSearches({
  profiles,
  squads,
}: {
  profiles: RecentProfileSearch[];
  squads: RecentSquadSearch[];
}) {
  if (profiles.length === 0 && squads.length === 0) return null;

  return (
    <div className="w-full max-w-2xl flex flex-col gap-4">
      {profiles.length > 0 && (
        <div>
          <h3 className="text-xs uppercase tracking-wide text-muted mb-2 text-center">
            Recherches récentes
          </h3>
          <div className="flex flex-wrap justify-center gap-2">
            {profiles.map((p) => (
              <Link
                key={`${p.platform}:${p.gameName}:${p.tagLine}`}
                href={`/profil/${p.platform}/${encodeURIComponent(p.gameName)}/${encodeURIComponent(p.tagLine)}`}
                className="text-xs rounded-full border border-panel-border bg-background-alt px-3 py-1.5 text-foreground hover:border-pink hover:text-pink-soft transition-colors"
              >
                {p.gameName}#{p.tagLine} <span className="text-muted uppercase">{p.platform}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {squads.length > 0 && (
        <div>
          <h3 className="text-xs uppercase tracking-wide text-muted mb-2 text-center">
            Équipes récentes
          </h3>
          <div className="flex flex-col items-center gap-1.5">
            {squads.map((s, i) => (
              <Link
                key={i}
                href={squadHref(s.platform, s.playerLabels)}
                className="text-xs rounded-lg border border-panel-border bg-background-alt px-3 py-1.5 text-foreground hover:border-pink hover:text-pink-soft transition-colors text-center"
              >
                {s.playerLabels.join(" · ")}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
