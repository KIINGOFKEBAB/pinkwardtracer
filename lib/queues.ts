export const QUEUE_LABELS: Record<number, string> = {
  420: "Ranked Solo/Duo",
  440: "Ranked Flex",
  400: "Normale (Draft)",
  430: "Normale (Aveugle)",
  450: "ARAM",
  900: "URF",
  1300: "Nexus Blitz",
  1400: "Ultimate Spellbook",
  1900: "URF (Aveugle)",
  0: "Partie personnalisée",
};

export function queueLabel(queueId: number, gameMode: string): string {
  return QUEUE_LABELS[queueId] ?? gameMode;
}

export function isRankedSolo(queueId: number): boolean {
  return queueId === 420;
}

export function isRankedFlex(queueId: number): boolean {
  return queueId === 440;
}
