import {
  getAccountByRiotId,
  getRecentMatchIds,
  getMatch,
  mapWithConcurrency,
  RiotApiError,
  type RiotAccount,
} from "./riot";
import { displayName, toScoreboardParticipant, type ScoreboardParticipant } from "./wards";
import { getDDragonVersion } from "./ddragon";
import { getSquadCache, setSquadCache } from "./db";

const MATCH_HISTORY_DEPTH = 50;
const MAX_COMMON_MATCHES = 15;

export interface SquadPlayerInput {
  gameName: string;
  tagLine: string;
}

export interface SquadPlayerMatchStat {
  puuid: string;
  displayName: string;
  championName: string;
  kills: number;
  deaths: number;
  assists: number;
  controlWardsBought: number;
  visionScore: number;
  isBestWarder: boolean;
  isWorstWarder: boolean;
}

export interface SquadMatchStats {
  matchId: string;
  win: boolean;
  gameDuration: number;
  gameCreation: number;
  gameMode: string;
  queueId: number;
  teamTotalWards: number;
  teamTotalVisionScore: number;
  players: SquadPlayerMatchStat[];
  participants: ScoreboardParticipant[];
}

export interface SquadPlayerAverage {
  puuid: string;
  displayName: string;
  gamesPlayed: number;
  avgWards: number;
  totalWards: number;
}

export interface SquadProfile {
  gamesFoundTogether: number;
  gamesSearchedPerPlayer: number;
  avgSquadWardsPerGame: number;
  avgSquadVisionScorePerGame: number;
  playerAverages: SquadPlayerAverage[];
}

export interface SquadResult {
  accounts: RiotAccount[];
  matches: SquadMatchStats[];
  profile: SquadProfile;
  ddragonVersion: string;
}

function matchIdSortKey(matchId: string): number {
  const suffix = matchId.split("_")[1];
  const n = Number(suffix);
  return Number.isFinite(n) ? n : 0;
}

export async function lookupSquad(
  platform: string,
  players: SquadPlayerInput[]
): Promise<SquadResult> {
  if (players.length !== 5) {
    throw new RiotApiError(400, "Il faut exactement 5 comptes pour former une équipe.");
  }

  const accounts: RiotAccount[] = [];
  for (const p of players) {
    try {
      const account = await getAccountByRiotId(platform, p.gameName, p.tagLine);
      accounts.push(account);
    } catch (err) {
      const reason = err instanceof RiotApiError ? err.message : "erreur inconnue";
      throw new RiotApiError(
        404,
        `Compte introuvable : ${p.gameName}#${p.tagLine} (${reason})`
      );
    }
  }

  const puuids = accounts.map((a) => a.puuid);
  const [histories, ddragonVersion] = await Promise.all([
    mapWithConcurrency(puuids, 2, (puuid) => getRecentMatchIds(platform, puuid, MATCH_HISTORY_DEPTH)),
    getDDragonVersion(),
  ]);

  const [first, ...rest] = histories.map((ids) => new Set(ids));
  const common = [...first].filter((id) => rest.every((set) => set.has(id)));

  if (common.length === 0) {
    throw new RiotApiError(
      404,
      `Aucune game commune trouvée entre ces 5 comptes sur leurs ${MATCH_HISTORY_DEPTH} dernières games respectives.`
    );
  }

  const commonToFetch = common
    .sort((a, b) => matchIdSortKey(b) - matchIdSortKey(a))
    .slice(0, MAX_COMMON_MATCHES);

  const matchDtos = await mapWithConcurrency(commonToFetch, 2, (id) => getMatch(platform, id));

  const matches: SquadMatchStats[] = [];
  for (const match of matchDtos) {
    const squadParticipants = match.info.participants.filter((p) => puuids.includes(p.puuid));
    if (squadParticipants.length !== 5) continue;
    const teamIds = new Set(squadParticipants.map((p) => p.teamId));
    if (teamIds.size !== 1) continue;

    const maxWards = Math.max(...squadParticipants.map((p) => p.visionWardsBoughtInGame ?? 0));
    const minWards = Math.min(...squadParticipants.map((p) => p.visionWardsBoughtInGame ?? 0));

    const playersStats: SquadPlayerMatchStat[] = squadParticipants.map((p) => {
      const wards = p.visionWardsBoughtInGame ?? 0;
      return {
        puuid: p.puuid,
        displayName: displayName(p),
        championName: p.championName,
        kills: p.kills,
        deaths: p.deaths,
        assists: p.assists,
        controlWardsBought: wards,
        visionScore: p.visionScore,
        isBestWarder: wards === maxWards && maxWards > minWards,
        isWorstWarder: wards === minWards && maxWards > minWards,
      };
    });

    const squadPuuidSet = new Set(puuids);
    const participants = match.info.participants
      .slice()
      .sort((a, b) => a.teamId - b.teamId)
      .map((p) => toScoreboardParticipant(p, squadPuuidSet));

    matches.push({
      matchId: match.metadata.matchId,
      win: squadParticipants[0].win,
      gameDuration: match.info.gameDuration,
      gameCreation: match.info.gameCreation,
      gameMode: match.info.gameMode,
      queueId: match.info.queueId,
      teamTotalWards: playersStats.reduce((sum, p) => sum + p.controlWardsBought, 0),
      teamTotalVisionScore: playersStats.reduce((sum, p) => sum + p.visionScore, 0),
      players: playersStats,
      participants,
    });
  }

  matches.sort((a, b) => b.gameCreation - a.gameCreation);

  if (matches.length === 0) {
    throw new RiotApiError(
      404,
      "Des games communes existent mais ces 5 comptes n'étaient jamais tous les 5 dans la même équipe (probablement en solo/duo contre les autres)."
    );
  }

  const gamesFoundTogether = matches.length;
  const avgSquadWardsPerGame =
    matches.reduce((sum, m) => sum + m.teamTotalWards, 0) / gamesFoundTogether;
  const avgSquadVisionScorePerGame =
    matches.reduce((sum, m) => sum + m.teamTotalVisionScore, 0) / gamesFoundTogether;

  const playerAverages: SquadPlayerAverage[] = accounts.map((account) => {
    const statsAcrossGames = matches.flatMap((m) =>
      m.players.filter((p) => p.puuid === account.puuid)
    );
    const totalWards = statsAcrossGames.reduce((sum, p) => sum + p.controlWardsBought, 0);
    return {
      puuid: account.puuid,
      displayName: `${account.gameName}#${account.tagLine}`,
      gamesPlayed: statsAcrossGames.length,
      avgWards: statsAcrossGames.length > 0 ? totalWards / statsAcrossGames.length : 0,
      totalWards,
    };
  });
  playerAverages.sort((a, b) => b.avgWards - a.avgWards);

  return {
    accounts,
    matches,
    profile: {
      gamesFoundTogether,
      gamesSearchedPerPlayer: MATCH_HISTORY_DEPTH,
      avgSquadWardsPerGame,
      avgSquadVisionScorePerGame,
      playerAverages,
    },
    ddragonVersion,
  };
}

const SQUAD_CACHE_TTL_MS = 30 * 60 * 1000;

function squadCacheKey(platform: string, players: SquadPlayerInput[]): string {
  const normalized = players
    .map((p) => `${p.gameName.trim().toLowerCase()}#${p.tagLine.trim().toLowerCase()}`)
    .sort();
  return `${platform}:${normalized.join("|")}`;
}

export interface CachedSquadResult extends SquadResult {
  cachedAt: number;
  fromCache: boolean;
}

/**
 * Cached wrapper around lookupSquad() — same freshness/fallback semantics
 * as getPlayerProfile() in lib/lookup.ts. The cache key is order-independent
 * (sorted riot ids) so the same 5 accounts hit the same entry regardless of
 * the order they were typed in.
 */
export async function getSquadProfile(
  platform: string,
  players: SquadPlayerInput[],
  forceRefresh = false
): Promise<CachedSquadResult> {
  const key = squadCacheKey(platform, players);
  const cached = await getSquadCache<SquadResult>(key);

  if (!forceRefresh && cached && Date.now() - cached.fetchedAt < SQUAD_CACHE_TTL_MS) {
    return { ...cached.payload, cachedAt: cached.fetchedAt, fromCache: true };
  }

  try {
    const result = await lookupSquad(platform, players);
    const labels = result.accounts.map((a) => `${a.gameName}#${a.tagLine}`);
    await setSquadCache(key, platform, labels, result);
    return { ...result, cachedAt: Date.now(), fromCache: false };
  } catch (err) {
    if (cached) {
      return { ...cached.payload, cachedAt: cached.fetchedAt, fromCache: true };
    }
    throw err;
  }
}
