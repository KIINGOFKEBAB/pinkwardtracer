import { PLATFORMS } from "./regions";

const CONTROL_WARD_ITEM_ID = 2055;

export { PLATFORMS } from "./regions";
export type { PlatformValue } from "./regions";

function continentFor(platform: string): string {
  const found = PLATFORMS.find((p) => p.value === platform);
  if (!found) throw new RiotApiError(400, `Région inconnue: ${platform}`);
  return found.continent;
}

export class RiotApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = "RiotApiError";
  }
}

function apiKey(): string {
  const key = process.env.RIOT_API_KEY;
  if (!key) {
    throw new RiotApiError(
      500,
      "RIOT_API_KEY n'est pas configurée sur le serveur. Ajoute-la dans .env.local (voir README)."
    );
  }
  return key;
}

const MAX_RATE_LIMIT_RETRIES = 4;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Proactive client-side throttle matching Riot's documented dev-key limits
// (20 req/1s, 100 req/2min), with a small safety margin. This keeps the app
// itself from ever firing a burst that trips the limiter, instead of only
// reacting to 429s after the fact — important for endpoints like the squad
// search that issue 10-25 requests in quick succession.
const PER_SECOND_LIMIT = 18;
const PER_TWO_MIN_LIMIT = 95;
const secondWindow: number[] = [];
const twoMinWindow: number[] = [];
let rateLimitLock: Promise<void> = Promise.resolve();

function pruneWindow(window: number[], spanMs: number, now: number) {
  while (window.length > 0 && now - window[0] >= spanMs) window.shift();
}

async function acquireRateLimitSlot(): Promise<void> {
  const previous = rateLimitLock;
  let release!: () => void;
  rateLimitLock = new Promise((resolve) => {
    release = resolve;
  });
  await previous;
  try {
    for (;;) {
      const now = Date.now();
      pruneWindow(secondWindow, 1000, now);
      pruneWindow(twoMinWindow, 120_000, now);

      if (secondWindow.length < PER_SECOND_LIMIT && twoMinWindow.length < PER_TWO_MIN_LIMIT) {
        secondWindow.push(now);
        twoMinWindow.push(now);
        return;
      }

      const waitForSecond =
        secondWindow.length >= PER_SECOND_LIMIT ? 1000 - (now - secondWindow[0]) + 5 : 0;
      const waitForTwoMin =
        twoMinWindow.length >= PER_TWO_MIN_LIMIT ? 120_000 - (now - twoMinWindow[0]) + 5 : 0;
      await sleep(Math.max(waitForSecond, waitForTwoMin, 10));
    }
  } finally {
    release();
  }
}

async function riotFetch<T>(url: string, attempt = 0): Promise<T> {
  await acquireRateLimitSlot();
  const res = await fetch(url, {
    headers: { "X-Riot-Token": apiKey() },
    cache: "no-store",
  });

  if (res.status === 429) {
    const retryAfterSeconds = Number(res.headers.get("Retry-After")) || 1;
    if (attempt < MAX_RATE_LIMIT_RETRIES) {
      await sleep(retryAfterSeconds * 1000);
      return riotFetch<T>(url, attempt + 1);
    }
    throw new RiotApiError(
      429,
      `Trop de requêtes envoyées à l'API Riot, même après plusieurs tentatives. Réessaie dans une minute.`
    );
  }
  if (res.status === 403 || res.status === 401) {
    throw new RiotApiError(
      res.status,
      "Clé API Riot invalide ou expirée. Les clés de développement expirent toutes les 24h : régénère-en une sur developer.riotgames.com et mets à jour RIOT_API_KEY."
    );
  }
  if (res.status === 404) {
    throw new RiotApiError(404, "Introuvable.");
  }
  if (!res.ok) {
    throw new RiotApiError(res.status, `Erreur API Riot (${res.status}) sur ${url}`);
  }
  return res.json() as Promise<T>;
}

export interface RiotAccount {
  puuid: string;
  gameName: string;
  tagLine: string;
}

export async function getAccountByRiotId(
  platform: string,
  gameName: string,
  tagLine: string
): Promise<RiotAccount> {
  const continent = continentFor(platform);
  const url = `https://${continent}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(
    gameName
  )}/${encodeURIComponent(tagLine)}`;
  return riotFetch<RiotAccount>(url);
}

export async function getMatchIds(
  platform: string,
  puuid: string,
  count: number
): Promise<string[]> {
  const continent = continentFor(platform);
  const url = `https://${continent}.api.riotgames.com/lol/match/v5/matches/by-puuid/${puuid}/ids?start=0&count=${count}&queue=420`;
  const rankedIds = await riotFetch<string[]>(url);
  if (rankedIds.length > 0) return rankedIds;

  const anyUrl = `https://${continent}.api.riotgames.com/lol/match/v5/matches/by-puuid/${puuid}/ids?start=0&count=${count}`;
  return riotFetch<string[]>(anyUrl);
}

export async function getRecentMatchIds(
  platform: string,
  puuid: string,
  count: number
): Promise<string[]> {
  const continent = continentFor(platform);
  const url = `https://${continent}.api.riotgames.com/lol/match/v5/matches/by-puuid/${puuid}/ids?start=0&count=${count}`;
  return riotFetch<string[]>(url);
}

export interface PerkStyleSelection {
  perk: number;
  var1: number;
  var2: number;
  var3: number;
}

export interface PerkStyle {
  description: string;
  style: number;
  selections: PerkStyleSelection[];
}

export interface Perks {
  statPerks: { offense: number; flex: number; defense: number };
  styles: PerkStyle[];
}

export interface MatchParticipant {
  puuid: string;
  riotIdGameName: string;
  riotIdTagline: string;
  summonerName: string;
  championName: string;
  teamId: number;
  win: boolean;
  visionWardsBoughtInGame: number;
  teamPosition: string;
  kills: number;
  deaths: number;
  assists: number;
  champLevel: number;
  totalMinionsKilled: number;
  neutralMinionsKilled: number;
  goldEarned: number;
  totalDamageDealtToChampions: number;
  totalDamageTaken: number;
  damageDealtToTurrets: number;
  visionScore: number;
  wardsPlaced: number;
  wardsKilled: number;
  item0: number;
  item1: number;
  item2: number;
  item3: number;
  item4: number;
  item5: number;
  item6: number;
  summoner1Id: number;
  summoner2Id: number;
  perks: Perks;
}

export interface MatchInfo {
  gameId: number;
  gameDuration: number;
  gameCreation: number;
  gameMode: string;
  queueId: number;
  participants: MatchParticipant[];
}

export interface MatchDto {
  metadata: { matchId: string; participants: string[] };
  info: MatchInfo;
}

export async function getMatch(platform: string, matchId: string): Promise<MatchDto> {
  const continent = continentFor(platform);
  const url = `https://${continent}.api.riotgames.com/lol/match/v5/matches/${matchId}`;
  return riotFetch<MatchDto>(url);
}

export interface TimelineEvent {
  type: string;
  timestamp: number;
  creatorId?: number;
  wardType?: string;
  position?: { x: number; y: number };
  participantId?: number;
  itemId?: number;
}

export interface TimelineFrame {
  timestamp: number;
  events: TimelineEvent[];
}

export interface MatchTimelineDto {
  metadata: { matchId: string; participants: string[] };
  info: { frameInterval: number; frames: TimelineFrame[] };
}

export async function getMatchTimeline(
  platform: string,
  matchId: string
): Promise<MatchTimelineDto> {
  const continent = continentFor(platform);
  const url = `https://${continent}.api.riotgames.com/lol/match/v5/matches/${matchId}/timeline`;
  return riotFetch<MatchTimelineDto>(url);
}

export interface LeagueEntry {
  queueType: string;
  tier: string;
  rank: string;
  leaguePoints: number;
  wins: number;
  losses: number;
}

export async function getLeagueEntries(
  platform: string,
  puuid: string
): Promise<LeagueEntry[]> {
  const url = `https://${platform}.api.riotgames.com/lol/league/v4/entries/by-puuid/${puuid}`;
  return riotFetch<LeagueEntry[]>(url);
}

export async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let index = 0;
  async function worker() {
    while (index < items.length) {
      const current = index++;
      results[current] = await fn(items[current]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

export async function getMatches(platform: string, matchIds: string[]): Promise<MatchDto[]> {
  return mapWithConcurrency(matchIds, 5, (id) => getMatch(platform, id));
}

export { CONTROL_WARD_ITEM_ID };
