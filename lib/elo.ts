export const TIER_LABELS: Record<string, string> = {
  IRON: "Fer",
  BRONZE: "Bronze",
  SILVER: "Argent",
  GOLD: "Or",
  PLATINUM: "Platine",
  EMERALD: "Émeraude",
  DIAMOND: "Diamant",
  MASTER: "Maître",
  GRANDMASTER: "Grand Maître",
  CHALLENGER: "Challenger",
};

export const TIER_COLORS: Record<string, string> = {
  IRON: "#8a8478",
  BRONZE: "#a9704a",
  SILVER: "#a7b6c2",
  GOLD: "#d8b877",
  PLATINUM: "#4fd1c5",
  EMERALD: "#34d399",
  DIAMOND: "#7c93f0",
  MASTER: "#c084fc",
  GRANDMASTER: "#f76d6d",
  CHALLENGER: "#ffe37a",
};

const NO_DIVISION_TIERS = new Set(["MASTER", "GRANDMASTER", "CHALLENGER"]);

export function formatRank(tier: string, rank: string, lp: number): string {
  const label = TIER_LABELS[tier] ?? tier;
  if (NO_DIVISION_TIERS.has(tier)) return `${label} · ${lp} LP`;
  return `${label} ${rank} · ${lp} LP`;
}

export function tierColor(tier: string): string {
  return TIER_COLORS[tier] ?? "#a893c2";
}
