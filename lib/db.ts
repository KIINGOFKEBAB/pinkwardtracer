import { createClient, type Client } from "@libsql/client";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const DATA_DIR = join(process.cwd(), "data");
const LOCAL_DB_PATH = join(DATA_DIR, "leaderboard.db");

declare global {
  var __pinkwardDb: Client | undefined;
  var __pinkwardSchemaReady: Promise<void> | undefined;
}

function getClient(): Client {
  if (globalThis.__pinkwardDb) return globalThis.__pinkwardDb;

  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;

  const client = url
    ? createClient({ url, authToken })
    : (() => {
        // No TURSO_DATABASE_URL set: fall back to a local SQLite file via the
        // same libsql client, so local dev needs zero cloud account/config.
        if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
        return createClient({ url: `file:${LOCAL_DB_PATH}` });
      })();

  globalThis.__pinkwardDb = client;
  return client;
}

async function ensureSchema(client: Client): Promise<void> {
  if (!globalThis.__pinkwardSchemaReady) {
    globalThis.__pinkwardSchemaReady = client
      .batch(
        [
          `CREATE TABLE IF NOT EXISTS players (
            puuid TEXT PRIMARY KEY,
            game_name TEXT NOT NULL,
            tag_line TEXT NOT NULL,
            platform TEXT NOT NULL,
            avg_wards REAL NOT NULL,
            games_analyzed INTEGER NOT NULL,
            best_game_wards INTEGER NOT NULL,
            times_top_buyer INTEGER NOT NULL,
            times_zero_wards INTEGER NOT NULL,
            badge_title TEXT NOT NULL,
            solo_tier TEXT,
            solo_rank TEXT,
            solo_lp INTEGER,
            solo_wins INTEGER,
            solo_losses INTEGER,
            updated_at INTEGER NOT NULL
          )`,
          `CREATE TABLE IF NOT EXISTS profile_cache (
            cache_key TEXT PRIMARY KEY,
            platform TEXT NOT NULL,
            game_name TEXT NOT NULL,
            tag_line TEXT NOT NULL,
            payload TEXT NOT NULL,
            fetched_at INTEGER NOT NULL
          )`,
          `CREATE TABLE IF NOT EXISTS squad_cache (
            cache_key TEXT PRIMARY KEY,
            platform TEXT NOT NULL,
            player_labels TEXT NOT NULL,
            payload TEXT NOT NULL,
            fetched_at INTEGER NOT NULL
          )`,
        ],
        "write"
      )
      .then(() => undefined);
  }
  return globalThis.__pinkwardSchemaReady;
}

async function getDb(): Promise<Client> {
  const client = getClient();
  await ensureSchema(client);
  return client;
}

export interface PlayerRecord {
  puuid: string;
  gameName: string;
  tagLine: string;
  platform: string;
  avgWards: number;
  gamesAnalyzed: number;
  bestGameWards: number;
  timesTopBuyer: number;
  timesZeroWards: number;
  badgeTitle: string;
  soloTier: string | null;
  soloRank: string | null;
  soloLP: number | null;
  soloWins: number | null;
  soloLosses: number | null;
}

export async function upsertPlayer(record: PlayerRecord): Promise<void> {
  const db = await getDb();
  await db.execute({
    sql: `INSERT INTO players (
      puuid, game_name, tag_line, platform, avg_wards, games_analyzed,
      best_game_wards, times_top_buyer, times_zero_wards, badge_title,
      solo_tier, solo_rank, solo_lp, solo_wins, solo_losses, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(puuid) DO UPDATE SET
      game_name = excluded.game_name,
      tag_line = excluded.tag_line,
      platform = excluded.platform,
      avg_wards = excluded.avg_wards,
      games_analyzed = excluded.games_analyzed,
      best_game_wards = excluded.best_game_wards,
      times_top_buyer = excluded.times_top_buyer,
      times_zero_wards = excluded.times_zero_wards,
      badge_title = excluded.badge_title,
      solo_tier = excluded.solo_tier,
      solo_rank = excluded.solo_rank,
      solo_lp = excluded.solo_lp,
      solo_wins = excluded.solo_wins,
      solo_losses = excluded.solo_losses,
      updated_at = excluded.updated_at`,
    args: [
      record.puuid,
      record.gameName,
      record.tagLine,
      record.platform,
      record.avgWards,
      record.gamesAnalyzed,
      record.bestGameWards,
      record.timesTopBuyer,
      record.timesZeroWards,
      record.badgeTitle,
      record.soloTier,
      record.soloRank,
      record.soloLP,
      record.soloWins,
      record.soloLosses,
      Date.now(),
    ],
  });
}

export interface LeaderboardRow extends PlayerRecord {
  updatedAt: number;
}

function mapRow(r: Record<string, unknown>): LeaderboardRow {
  return {
    puuid: r.puuid as string,
    gameName: r.game_name as string,
    tagLine: r.tag_line as string,
    platform: r.platform as string,
    avgWards: r.avg_wards as number,
    gamesAnalyzed: r.games_analyzed as number,
    bestGameWards: r.best_game_wards as number,
    timesTopBuyer: r.times_top_buyer as number,
    timesZeroWards: r.times_zero_wards as number,
    badgeTitle: r.badge_title as string,
    soloTier: r.solo_tier as string | null,
    soloRank: r.solo_rank as string | null,
    soloLP: r.solo_lp as number | null,
    soloWins: r.solo_wins as number | null,
    soloLosses: r.solo_losses as number | null,
    updatedAt: r.updated_at as number,
  };
}

export async function getLeaderboard(limit = 50): Promise<LeaderboardRow[]> {
  const db = await getDb();
  const result = await db.execute({
    sql: `SELECT * FROM players WHERE games_analyzed >= 3 ORDER BY avg_wards DESC, games_analyzed DESC LIMIT ?`,
    args: [limit],
  });
  return result.rows.map((r) => mapRow(r as unknown as Record<string, unknown>));
}

export async function getPlayerCount(): Promise<number> {
  const db = await getDb();
  const result = await db.execute(`SELECT COUNT(*) as count FROM players`);
  return Number(result.rows[0].count);
}

export interface RankedPlayer extends LeaderboardRow {
  rank: number;
}

export interface PlayerRankInfo {
  rank: number;
  total: number;
  neighbors: RankedPlayer[];
}

/** Position d'un joueur dans le classement maison, avec ses voisins immédiats (2 au-dessus, 2 en-dessous). */
export async function getPlayerRank(puuid: string): Promise<PlayerRankInfo | null> {
  const db = await getDb();
  const result = await db.execute(
    `SELECT * FROM players WHERE games_analyzed >= 3 ORDER BY avg_wards DESC, games_analyzed DESC`
  );

  const ranked: RankedPlayer[] = result.rows.map((r, i) => ({
    ...mapRow(r as unknown as Record<string, unknown>),
    rank: i + 1,
  }));
  const idx = ranked.findIndex((r) => r.puuid === puuid);
  if (idx === -1) return null;

  const start = Math.max(0, idx - 2);
  const end = Math.min(ranked.length, idx + 3);

  return { rank: idx + 1, total: ranked.length, neighbors: ranked.slice(start, end) };
}

const CACHE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // prune entries older than this

export interface CacheEntry<T> {
  payload: T;
  fetchedAt: number;
}

export async function getProfileCache<T>(cacheKey: string): Promise<CacheEntry<T> | null> {
  const db = await getDb();
  const result = await db.execute({
    sql: `SELECT payload, fetched_at FROM profile_cache WHERE cache_key = ?`,
    args: [cacheKey],
  });
  const row = result.rows[0];
  if (!row) return null;
  return { payload: JSON.parse(row.payload as string) as T, fetchedAt: Number(row.fetched_at) };
}

export async function setProfileCache<T>(
  cacheKey: string,
  platform: string,
  gameName: string,
  tagLine: string,
  payload: T
): Promise<void> {
  const db = await getDb();
  await db.execute({
    sql: `INSERT INTO profile_cache (cache_key, platform, game_name, tag_line, payload, fetched_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(cache_key) DO UPDATE SET
       platform = excluded.platform,
       game_name = excluded.game_name,
       tag_line = excluded.tag_line,
       payload = excluded.payload,
       fetched_at = excluded.fetched_at`,
    args: [cacheKey, platform, gameName, tagLine, JSON.stringify(payload), Date.now()],
  });
  await db.execute({
    sql: `DELETE FROM profile_cache WHERE fetched_at < ?`,
    args: [Date.now() - CACHE_MAX_AGE_MS],
  });
}

export interface RecentProfileSearch {
  platform: string;
  gameName: string;
  tagLine: string;
  fetchedAt: number;
}

export async function getRecentProfileSearches(limit = 8): Promise<RecentProfileSearch[]> {
  const db = await getDb();
  const result = await db.execute({
    sql: `SELECT platform, game_name, tag_line, fetched_at FROM profile_cache ORDER BY fetched_at DESC LIMIT ?`,
    args: [limit],
  });
  return result.rows.map((r) => ({
    platform: r.platform as string,
    gameName: r.game_name as string,
    tagLine: r.tag_line as string,
    fetchedAt: Number(r.fetched_at),
  }));
}

export async function getSquadCache<T>(cacheKey: string): Promise<CacheEntry<T> | null> {
  const db = await getDb();
  const result = await db.execute({
    sql: `SELECT payload, fetched_at FROM squad_cache WHERE cache_key = ?`,
    args: [cacheKey],
  });
  const row = result.rows[0];
  if (!row) return null;
  return { payload: JSON.parse(row.payload as string) as T, fetchedAt: Number(row.fetched_at) };
}

export async function setSquadCache<T>(
  cacheKey: string,
  platform: string,
  playerLabels: string[],
  payload: T
): Promise<void> {
  const db = await getDb();
  await db.execute({
    sql: `INSERT INTO squad_cache (cache_key, platform, player_labels, payload, fetched_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(cache_key) DO UPDATE SET
       platform = excluded.platform,
       player_labels = excluded.player_labels,
       payload = excluded.payload,
       fetched_at = excluded.fetched_at`,
    args: [cacheKey, platform, JSON.stringify(playerLabels), JSON.stringify(payload), Date.now()],
  });
  await db.execute({
    sql: `DELETE FROM squad_cache WHERE fetched_at < ?`,
    args: [Date.now() - CACHE_MAX_AGE_MS],
  });
}

export interface RecentSquadSearch {
  platform: string;
  playerLabels: string[];
  fetchedAt: number;
}

export async function getRecentSquadSearches(limit = 5): Promise<RecentSquadSearch[]> {
  const db = await getDb();
  const result = await db.execute({
    sql: `SELECT platform, player_labels, fetched_at FROM squad_cache ORDER BY fetched_at DESC LIMIT ?`,
    args: [limit],
  });
  return result.rows.map((r) => ({
    platform: r.platform as string,
    playerLabels: JSON.parse(r.player_labels as string) as string[],
    fetchedAt: Number(r.fetched_at),
  }));
}
