import Link from "next/link";
import { freshnessLabel } from "@/lib/format";

export function RefreshBar({
  fetchedAt,
  fromCache,
  refreshHref,
}: {
  fetchedAt: number;
  fromCache: boolean;
  refreshHref: string;
}) {
  return (
    <div className="flex items-center justify-center gap-2 text-xs text-muted">
      <span>
        {fromCache ? "Servi depuis le cache" : "Données fraîches"} · mis à jour{" "}
        {freshnessLabel(fetchedAt)}
      </span>
      <Link href={refreshHref} className="text-pink-soft hover:text-pink underline underline-offset-4">
        Actualiser
      </Link>
    </div>
  );
}
