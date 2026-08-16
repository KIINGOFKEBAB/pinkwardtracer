import { DatabaseSync } from "node:sqlite";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const DATA_DIR = join(process.cwd(), "data");
const DB_PATH = join(DATA_DIR, "leaderboard.db");

declare global {
  var __pinkwardDb: DatabaseSync | undefined;
}

function getDb(): DatabaseSync {
  if (globalThis.__pinkwardDb) return globalThis.__pinkwardDb;

  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    CREATE TABLE IF NOT EXISTS players (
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
    )
  `);
  db.exec(`
    CREATE TABLE IF NOT EXISTS profile_cache (
      cache_key TEXT PRIMARY KEY,
      platform TEXT NOT NULL,
      game_name TEXT NOT NULL,
      tag_line TEXT NOT NULL,
      payload TEXT NOT NULL,
      fetched_at INTEGER NOT NULL
    )
  `);
  db.exec(`
    CREATE TABLE IF NOT EXISTS squad_cache (
      cache_key TEXT PRIMARY KEY,
      platform TEXT NOT NULL,
      player_labels TEXT NOT NULL,
      payload TEXT NOT NULL,
      fetched_at INTEGER NOT NULL
    )
  `);
  globalThis.__pinkwardDb = db;
  return db;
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

export function upsertPlayer(record: PlayerRecord): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO players (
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
      updated_at = excluded.updated_at`
  ).run(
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
    Date.now()
  );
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

export function getLeaderboard(limit = 50): LeaderboardRow[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM players WHERE games_analyzed >= 3 ORDER BY avg_wards DESC, games_analyzed DESC LIMIT ?`
    )
    .all(limit) as Record<string, unknown>[];

  return rows.map(mapRow);
}

export function getPlayerCount(): number {
  const db = getDb();
  const row = db.prepare(`SELECT COUNT(*) as count FROM players`).get() as { count: number };
  return row.count;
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
export function getPlayerRank(puuid: string): PlayerRankInfo | null {
  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM players WHERE games_analyzed >= 3 ORDER BY avg_wards DESC, games_analyzed DESC`)
    .all() as Record<string, unknown>[];

  const ranked: RankedPlayer[] = rows.map((r, i) => ({ ...mapRow(r), rank: i + 1 }));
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

export function getProfileCache<T>(cacheKey: string): CacheEntry<T> | null {
  const db = getDb();
  const row = db.prepare(`SELECT payload, fetched_at FROM profile_cache WHERE cache_key = ?`).get(cacheKey) as
    | { payload: string; fetched_at: number }
    | undefined;
  if (!row) return null;
  return { payload: JSON.parse(row.payload) as T, fetchedAt: row.fetched_at };
}

export function setProfileCache<T>(
  cacheKey: string,
  platform: string,
  gameName: string,
  tagLine: string,
  payload: T
): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO profile_cache (cache_key, platform, game_name, tag_line, payload, fetched_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(cache_key) DO UPDATE SET
       platform = excluded.platform,
       game_name = excluded.game_name,
       tag_line = excluded.tag_line,
       payload = excluded.payload,
       fetched_at = excluded.fetched_at`
  ).run(cacheKey, platform, gameName, tagLine, JSON.stringify(payload), Date.now());
  db.prepare(`DELETE FROM profile_cache WHERE fetched_at < ?`).run(Date.now() - CACHE_MAX_AGE_MS);
}

export interface RecentProfileSearch {
  platform: string;
  gameName: string;
  tagLine: string;
  fetchedAt: number;
}

export function getRecentProfileSearches(limit = 8): RecentProfileSearch[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT platform, game_name, tag_line, fetched_at FROM profile_cache ORDER BY fetched_at DESC LIMIT ?`)
    .all(limit) as { platform: string; game_name: string; tag_line: string; fetched_at: number }[];
  return rows.map((r) => ({
    platform: r.platform,
    gameName: r.game_name,
    tagLine: r.tag_line,
    fetchedAt: r.fetched_at,
  }));
}

export function getSquadCache<T>(cacheKey: string): CacheEntry<T> | null {
  const db = getDb();
  const row = db.prepare(`SELECT payload, fetched_at FROM squad_cache WHERE cache_key = ?`).get(cacheKey) as
    | { payload: string; fetched_at: number }
    | undefined;
  if (!row) return null;
  return { payload: JSON.parse(row.payload) as T, fetchedAt: row.fetched_at };
}

export function setSquadCache<T>(
  cacheKey: string,
  platform: string,
  playerLabels: string[],
  payload: T
): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO squad_cache (cache_key, platform, player_labels, payload, fetched_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(cache_key) DO UPDATE SET
       platform = excluded.platform,
       player_labels = excluded.player_labels,
       payload = excluded.payload,
       fetched_at = excluded.fetched_at`
  ).run(cacheKey, platform, JSON.stringify(playerLabels), JSON.stringify(payload), Date.now());
  db.prepare(`DELETE FROM squad_cache WHERE fetched_at < ?`).run(Date.now() - CACHE_MAX_AGE_MS);
}

export interface RecentSquadSearch {
  platform: string;
  playerLabels: string[];
  fetchedAt: number;
}

export function getRecentSquadSearches(limit = 5): RecentSquadSearch[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT platform, player_labels, fetched_at FROM squad_cache ORDER BY fetched_at DESC LIMIT ?`)
    .all(limit) as { platform: string; player_labels: string; fetched_at: number }[];
  return rows.map((r) => ({
    platform: r.platform,
    playerLabels: JSON.parse(r.player_labels) as string[],
    fetchedAt: r.fetched_at,
  }));
}
