import { NextRequest, NextResponse } from "next/server";
import { getMatchTimeline, CONTROL_WARD_ITEM_ID, RiotApiError } from "@/lib/riot";

export interface WardPurchase {
  minute: number;
  timestamp: number;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const platform = String(body.platform ?? "").trim();
    const matchId = String(body.matchId ?? "").trim();
    const puuid = String(body.puuid ?? "").trim();

    if (!platform || !matchId || !puuid) {
      return NextResponse.json(
        { error: "platform, matchId et puuid sont requis." },
        { status: 400 }
      );
    }

    const timeline = await getMatchTimeline(platform, matchId);
    const participantId = timeline.metadata.participants.indexOf(puuid) + 1;
    if (participantId === 0) {
      return NextResponse.json({ error: "Joueur introuvable dans cette game." }, { status: 404 });
    }

    const purchases: WardPurchase[] = [];
    for (const frame of timeline.info.frames) {
      for (const event of frame.events) {
        if (
          event.type === "ITEM_PURCHASED" &&
          event.participantId === participantId &&
          event.itemId === CONTROL_WARD_ITEM_ID
        ) {
          purchases.push({
            minute: Math.floor(event.timestamp / 60000),
            timestamp: event.timestamp,
          });
        }
      }
    }
    purchases.sort((a, b) => a.timestamp - b.timestamp);

    return NextResponse.json({ purchases });
  } catch (err) {
    if (err instanceof RiotApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error(err);
    return NextResponse.json({ error: "Une erreur inattendue est survenue." }, { status: 500 });
  }
}
