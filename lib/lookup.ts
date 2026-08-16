import {
  getAccountByRiotId,
  getMatchIds,
  getMatches,
  getLeagueEntries,
  RiotApiError,
  type RiotAccount,
  type LeagueEntry,
} from "./riot";
import { computeMatchStats, computeProfileStats, type MatchWardStats, type ProfileStats } from "./wards";
import { getDDragonVersion } from "./ddragon";
import { upsertPlayer } from "./db";

const MATCH_COUNT = 10;

export interface LookupResult {
  account: RiotAccount;
  matches: MatchWardStats[];
  profile: ProfileStats;
  soloRank: LeagueEntry | null;
  ddragonVersion: string;
}

export async function lookupPlayer(
  gameName: string,
  tagLine: string,
  platform: string
): Promise<LookupResult> {
  const account = await getAccountByRiotId(platform, gameName, tagLine);
  const matchIds = await getMatchIds(platform, account.puuid, MATCH_COUNT);

  if (matchIds.length === 0) {
    throw new RiotApiError(404, "Aucune game trouvée pour ce compte.");
  }

  const [matches, leagueEntries, ddragonVersion] = await Promise.all([
    getMatches(platform, matchIds),
    getLeagueEntries(platform, account.puuid).catch(() => []),
    getDDragonVersion(),
  ]);

  const matchStats = matches
    .map((m, i) => computeMatchStats(m, account.puuid, i))
    .filter((m): m is NonNullable<typeof m> => m !== null)
    .sort((a, b) => b.gameCreation - a.gameCreation);

  const profile = computeProfileStats(matchStats);
  const soloRank = leagueEntries.find((e) => e.queueType === "RANKED_SOLO_5x5") ?? null;

  upsertPlayer({
    puuid: account.puuid,
    gameName: account.gameName,
    tagLine: account.tagLine,
    platform,
    avgWards: profile.avgWards,
    gamesAnalyzed: profile.gamesAnalyzed,
    bestGameWards: profile.bestGameWards,
    timesTopBuyer: profile.timesTopBuyer,
    timesZeroWards: profile.timesZeroWards,
    badgeTitle: profile.badge.title,
    soloTier: soloRank?.tier ?? null,
    soloRank: soloRank?.rank ?? null,
    soloLP: soloRank?.leaguePoints ?? null,
    soloWins: soloRank?.wins ?? null,
    soloLosses: soloRank?.losses ?? null,
  });

  return { account, matches: matchStats, profile, soloRank, ddragonVersion };
}
