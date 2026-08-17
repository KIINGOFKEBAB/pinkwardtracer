import {
  getAccountByRiotId,
  getRecentMatchIds,
  getMatches,
  getLeagueEntries,
  RiotApiError,
  type RiotAccount,
  type LeagueEntry,
} from "./riot";
import { computeMatchStats, computeProfileStats, type MatchWardStats, type ProfileStats } from "./wards";
import { getDDragonVersion } from "./ddragon";
import { upsertPlayer, getProfileCache, setProfileCache } from "./db";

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
  const matchIds = await getRecentMatchIds(platform, account.puuid, MATCH_COUNT);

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

  await upsertPlayer({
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

const PROFILE_CACHE_TTL_MS = 15 * 60 * 1000;

function profileCacheKey(platform: string, gameName: string, tagLine: string): string {
  return `${platform}:${gameName.trim().toLowerCase()}:${tagLine.trim().toLowerCase()}`;
}

export interface CachedLookupResult extends LookupResult {
  cachedAt: number;
  fromCache: boolean;
}

/**
 * Cached wrapper around lookupPlayer(). Serves a fresh-enough cache entry
 * without touching the Riot API at all; on a stale/missing cache or an
 * explicit refresh it fetches live and updates the cache. If the live fetch
 * fails (e.g. rate limited) but a cache entry exists, that stale entry is
 * served instead of a hard error.
 */
export async function getPlayerProfile(
  gameName: string,
  tagLine: string,
  platform: string,
  forceRefresh = false
): Promise<CachedLookupResult> {
  const key = profileCacheKey(platform, gameName, tagLine);
  const cached = await getProfileCache<LookupResult>(key);

  if (!forceRefresh && cached && Date.now() - cached.fetchedAt < PROFILE_CACHE_TTL_MS) {
    return { ...cached.payload, cachedAt: cached.fetchedAt, fromCache: true };
  }

  try {
    const result = await lookupPlayer(gameName, tagLine, platform);
    await setProfileCache(key, platform, result.account.gameName, result.account.tagLine, result);
    return { ...result, cachedAt: Date.now(), fromCache: false };
  } catch (err) {
    if (cached) {
      return { ...cached.payload, cachedAt: cached.fetchedAt, fromCache: true };
    }
    throw err;
  }
}
