import { NextRequest, NextResponse } from "next/server";
import { getAccountByRiotId, getMatchIds, getMatches, RiotApiError } from "@/lib/riot";
import { computeMatchStats, computeProfileStats } from "@/lib/wards";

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

    const matches = await getMatches(platform, matchIds);
    const matchStats = matches
      .map((m, i) => computeMatchStats(m, account.puuid, i))
      .filter((m): m is NonNullable<typeof m> => m !== null)
      .sort((a, b) => b.gameCreation - a.gameCreation);

    const profile = computeProfileStats(matchStats);

    return NextResponse.json({
      account,
      matches: matchStats,
      profile,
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
