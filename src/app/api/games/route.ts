import { NextRequest, NextResponse } from "next/server";
import { getIgdbGame, isIgdbConfigured } from "@/lib/igdb";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const rawId = new URL(request.url).searchParams.get("id")?.trim();
  const id = Number(rawId);

  if (!rawId || !Number.isInteger(id) || id <= 0) {
    return NextResponse.json(
      { error: "A valid game id is required" },
      { status: 400 }
    );
  }

  if (!isIgdbConfigured()) {
    return NextResponse.json(
      { error: "Game details are not configured" },
      { status: 503 }
    );
  }

  try {
    const game = await getIgdbGame(id);

    if (!game) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }

    return NextResponse.json(game, {
      headers: {
        "Cache-Control":
          "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    });
  } catch (error) {
    console.error("Failed to load the game from IGDB:", error);
    return NextResponse.json(
      { error: "Failed to load game details" },
      { status: 502 }
    );
  }
}
