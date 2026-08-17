import Link from "next/link";
import type { PlayerRankInfo } from "@/lib/db";

export function LeaderboardPosition({
  rankInfo,
  currentPuuid,
}: {
  rankInfo: PlayerRankInfo | null;
  currentPuuid: string;
}) {
  if (!rankInfo) {
    return (
      <div>
        <p className="text-sm text-muted">
          Pas encore assez de games analysées pour apparaître au classement maison
          (minimum 3).
        </p>
        <Link
          href="/classement"
          className="text-xs text-pink-soft hover:text-pink underline underline-offset-4 mt-3 inline-block"
        >
          Voir le classement complet →
        </Link>
      </div>
    );
  }

  const maxWards = Math.max(1, ...rankInfo.neighbors.map((n) => n.avgWards));

  return (
    <div>
      <div className="flex flex-col gap-1.5">
        {rankInfo.neighbors.map((p) => {
          const isMe = p.puuid === currentPuuid;
          return (
            <div key={p.puuid} className="flex items-center gap-2">
              <span
                className={`w-6 text-xs tabular-nums text-right ${
                  isMe ? "text-pink-soft font-semibold" : "text-muted"
                }`}
              >
                {p.rank}
              </span>
              <Link
                href={`/profil/${p.platform}/${encodeURIComponent(p.gameName)}/${encodeURIComponent(p.tagLine)}`}
                className={`w-28 sm:w-32 truncate text-xs ${
                  isMe ? "text-pink-soft font-semibold" : "text-muted hover:text-foreground"
                }`}
                title={`${p.gameName}#${p.tagLine}`}
              >
                {isMe ? "→ " : ""}
                {p.gameName}
              </Link>
              <div className="flex-1 h-2 rounded-full bg-background-alt overflow-hidden">
                <div
                  className={`h-full rounded-full ${isMe ? "bg-chart-pink" : "bg-chart-violet"}`}
                  style={{ width: `${Math.max(4, (p.avgWards / maxWards) * 100)}%` }}
                />
              </div>
              <span
                className={`w-8 text-right text-xs tabular-nums ${
                  isMe ? "text-pink-soft font-semibold" : "text-muted"
                }`}
              >
                {p.avgWards.toFixed(1)}
              </span>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-muted mt-4">
        #{rankInfo.rank} sur {rankInfo.total} joueurs tracés. Classement maison, pas un vrai
        classement Riot.
      </p>
      <Link
        href="/classement"
        className="text-xs text-pink-soft hover:text-pink underline underline-offset-4 mt-1 inline-block"
      >
        Voir le classement complet →
      </Link>
    </div>
  );
}
