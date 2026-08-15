import { NextRequest, NextResponse } from "next/server";
import { getAccountByRiotId, getMatchIds, getMatches, getLeagueEntries, RiotApiError } from "@/lib/riot";
import { computeMatchStats, computeProfileStats } from "@/lib/wards";
import { getDDragonVersion } from "@/lib/ddragon";
import { upsertPlayer } from "@/lib/db";

const MATCH_COUNT = 10;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const gameName = String(body.gameName ?? "").trim();
    const tagLine = String(body.tagLine ?? "").trim();
    const platform = String(body.platform ?? "").trim();

    if (!gameName || !tagLine || !platform) {
      return NextResponse.json(
        { error: "Nom d'invocateur, tag et région sont requis." },
        { status: 400 }
      );
    }

    const account = await getAccountByRiotId(platform, gameName, tagLine);
    const matchIds = await getMatchIds(platform, account.puuid, MATCH_COUNT);

    if (matchIds.length === 0) {
      return NextResponse.json(
        { error: "Aucune game trouvée pour ce compte." },
        { status: 404 }
      );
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

    return NextResponse.json({
      account,
      matches: matchStats,
      profile,
      soloRank,
      ddragonVersion,
    });
  } catch (err) {
    if (err instanceof RiotApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error(err);
    return NextResponse.json(
      { error: "Une erreur inattendue est survenue." },
      { status: 500 }
    );
  }
}
