import { queueLabel, isRankedSolo, isRankedFlex } from "@/lib/queues";

export function QueueBadge({ queueId, gameMode }: { queueId: number; gameMode: string }) {
  const label = queueLabel(queueId, gameMode);
  const className = isRankedSolo(queueId)
    ? "bg-pink/15 text-pink-soft"
    : isRankedFlex(queueId)
      ? "bg-violet/20 text-violet-bright"
      : "bg-background-alt text-muted";

  return (
    <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full whitespace-nowrap ${className}`}>
      {label}
    </span>
  );
}
