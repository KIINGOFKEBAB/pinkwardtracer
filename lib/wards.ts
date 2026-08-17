import type { MatchDto, MatchParticipant } from "./riot";

export interface TeammateWardStat {
  puuid: string;
  displayName: string;
  championName: string;
  wards: number;
  isSearchedPlayer: boolean;
}

export interface ScoreboardParticipant {
  puuid: string;
  displayName: string;
  championName: string;
  teamId: number;
  teamPosition: string;
  win: boolean;
  isHighlighted: boolean;
  kills: number;
  deaths: number;
  assists: number;
  champLevel: number;
  cs: number;
  goldEarned: number;
  damageDealtToChampions: number;
  damageTaken: number;
  visionScore: number;
  wardsPlaced: number;
  wardsKilled: number;
  controlWardsBought: number;
  items: number[];
  summoner1Id: number;
  summoner2Id: number;
  primaryRuneTree?: number;
  secondaryRuneTree?: number;
}

export interface MatchWardStats {
  matchId: string;
  win: boolean;
  gameDuration: number;
  gameCreation: number;
  gameMode: string;
  queueId: number;
  championName: string;
  playerWards: number;
  teamAvgOthers: number;
  teamRank: number;
  teamSize: number;
  team: TeammateWardStat[];
  participants: ScoreboardParticipant[];
  quip: string;
}

export interface ProfileStats {
  gamesAnalyzed: number;
  avgWards: number;
  bestGameWards: number;
  timesTopBuyer: number;
  timesZeroWards: number;
  timesCarriedVisionAlone: number;
  badge: { title: string; description: string };
}

export function displayName(p: MatchParticipant): string {
  if (p.riotIdGameName) {
    return p.riotIdTagline ? `${p.riotIdGameName}#${p.riotIdTagline}` : p.riotIdGameName;
  }
  return p.summonerName || "Invocateur inconnu";
}

export function toScoreboardParticipant(
  p: MatchParticipant,
  highlightPuuids: ReadonlySet<string>
): ScoreboardParticipant {
  const styles = p.perks?.styles ?? [];
  const primary = styles.find((s) => s.description === "primaryStyle");
  const secondary = styles.find((s) => s.description === "subStyle");

  return {
    puuid: p.puuid,
    displayName: displayName(p),
    championName: p.championName,
    teamId: p.teamId,
    teamPosition: p.teamPosition,
    win: p.win,
    isHighlighted: highlightPuuids.has(p.puuid),
    kills: p.kills,
    deaths: p.deaths,
    assists: p.assists,
    champLevel: p.champLevel,
    cs: (p.totalMinionsKilled ?? 0) + (p.neutralMinionsKilled ?? 0),
    goldEarned: p.goldEarned,
    damageDealtToChampions: p.totalDamageDealtToChampions,
    damageTaken: p.totalDamageTaken,
    visionScore: p.visionScore,
    wardsPlaced: p.wardsPlaced,
    wardsKilled: p.wardsKilled,
    controlWardsBought: p.visionWardsBoughtInGame ?? 0,
    items: [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5, p.item6],
    summoner1Id: p.summoner1Id,
    summoner2Id: p.summoner2Id,
    primaryRuneTree: primary?.style,
    secondaryRuneTree: secondary?.style,
  };
}

const QUIPS = {
  soloCarry: [
    "Tu portes la vision de toute l'équipe sur ton dos. Littéralement seul(e) au monde.",
    "Pendant que les autres farmaient, toi tu sauvais la vision de cette game à toi tout(e) seul(e).",
    "Sans toi cette équipe jouait à colin-maillard. Respect.",
  ],
  topBuyer: [
    "Meilleur(e) acheteur(se) de pink de l'équipe. Le titre ne paie pas le loyer, mais bravo.",
    "T'étais devant tout le monde sur les wards. Un(e) vrai(e) soldat(e) de l'ombre.",
  ],
  zero: [
    "Zéro pink ward achetée. L'équipe jouait à l'aveugle, et toi aussi.",
    "0 ward. Soit t'étais riche en or, soit t'as juste laissé les autres gérer la vision.",
  ],
  belowAvg: [
    "En dessous de la moyenne de l'équipe. Il reste une pink à 75 golds dans ton inventaire imaginaire.",
    "Un peu léger sur la vision cette game. Le support pleure en silence.",
  ],
  aboveAvg: [
    "Au-dessus de la moyenne de l'équipe. Pas mal, continue comme ça.",
  ],
} as const;

function pick(arr: readonly string[], seed: number): string {
  return arr[seed % arr.length];
}

export function computeMatchStats(match: MatchDto, targetPuuid: string, seed: number): MatchWardStats | null {
  const target = match.info.participants.find((p) => p.puuid === targetPuuid);
  if (!target) return null;

  const teammates = match.info.participants.filter((p) => p.teamId === target.teamId);
  const team: TeammateWardStat[] = teammates
    .map((p) => ({
      puuid: p.puuid,
      displayName: displayName(p),
      championName: p.championName,
      wards: p.visionWardsBoughtInGame ?? 0,
      isSearchedPlayer: p.puuid === targetPuuid,
    }))
    .sort((a, b) => b.wards - a.wards);

  const playerWards = target.visionWardsBoughtInGame ?? 0;
  const others = teammates.filter((p) => p.puuid !== targetPuuid);
  const othersTotal = others.reduce((sum, p) => sum + (p.visionWardsBoughtInGame ?? 0), 0);
  const teamAvgOthers = others.length > 0 ? othersTotal / others.length : 0;
  const teamRank = team.findIndex((t) => t.isSearchedPlayer) + 1;

  let quip: string;
  if (playerWards > 0 && othersTotal === 0) {
    quip = pick(QUIPS.soloCarry, seed);
  } else if (teamRank === 1 && playerWards > 0) {
    quip = pick(QUIPS.topBuyer, seed);
  } else if (playerWards === 0) {
    quip = pick(QUIPS.zero, seed);
  } else if (playerWards < teamAvgOthers) {
    quip = pick(QUIPS.belowAvg, seed);
  } else {
    quip = pick(QUIPS.aboveAvg, seed);
  }

  const highlightSet = new Set([targetPuuid]);
  const participants = match.info.participants
    .slice()
    .sort((a, b) => a.teamId - b.teamId)
    .map((p) => toScoreboardParticipant(p, highlightSet));

  return {
    matchId: match.metadata.matchId,
    win: target.win,
    gameDuration: match.info.gameDuration,
    gameCreation: match.info.gameCreation,
    gameMode: match.info.gameMode,
    queueId: match.info.queueId,
    championName: target.championName,
    playerWards,
    teamAvgOthers,
    teamRank,
    teamSize: team.length,
    team,
    participants,
    quip,
  };
}

function badgeFor(avgWards: number, timesCarriedAlone: number, gamesAnalyzed: number): { title: string; description: string } {
  const aloneRatio = gamesAnalyzed > 0 ? timesCarriedAlone / gamesAnalyzed : 0;

  if (avgWards === 0) {
    return {
      title: "Vision Aveugle",
      description: "0 pink ward de moyenne. Tu joues cette game les yeux fermés, comme tout le monde en soloQ.",
    };
  }
  if (aloneRatio >= 0.5) {
    return {
      title: "Culte de la Pink Ward",
      description: "Plus de la moitié de tes games, t'es le/la seul(e) à acheter des control wards. Un sacerdoce.",
    };
  }
  if (avgWards >= 3) {
    return {
      title: "Gardien(ne) de la Vision",
      description: "Une moyenne solide de pink wards par game. L'équipe voit venir les ganks grâce à toi.",
    };
  }
  if (avgWards >= 1.5) {
    return {
      title: "Sentinelle de la Brume",
      description: "Tu fais ta part sur la vision, sans plus. Correct, sans être un héros.",
    };
  }
  if (avgWards >= 0.5) {
    return {
      title: "Acheteur(se) Occasionnel(le)",
      description: "Une pink de temps en temps, quand t'y penses. On a vu pire.",
    };
  }
  return {
    title: "Touriste de la Pink Ward",
    description: "Tu sais que ça existe, mais tu préfères investir dans autre chose. Les enemy junglers te disent merci.",
  };
}

export function computeProfileStats(matches: MatchWardStats[]): ProfileStats {
  const gamesAnalyzed = matches.length;
  const totalWards = matches.reduce((sum, m) => sum + m.playerWards, 0);
  const avgWards = gamesAnalyzed > 0 ? totalWards / gamesAnalyzed : 0;
  const bestGameWards = matches.reduce((max, m) => Math.max(max, m.playerWards), 0);
  const timesTopBuyer = matches.filter((m) => m.teamRank === 1 && m.playerWards > 0).length;
  const timesZeroWards = matches.filter((m) => m.playerWards === 0).length;
  const timesCarriedVisionAlone = matches.filter(
    (m) => m.playerWards > 0 && m.teamAvgOthers === 0
  ).length;

  return {
    gamesAnalyzed,
    avgWards,
    bestGameWards,
    timesTopBuyer,
    timesZeroWards,
    timesCarriedVisionAlone,
    badge: badgeFor(avgWards, timesCarriedVisionAlone, gamesAnalyzed),
  };
}
