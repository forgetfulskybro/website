import { NextRequest, NextResponse } from "next/server";
import { getSongLyrics } from "@/lib/music";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = new URL(request.url).searchParams;
  const artist = params.get("artist")?.trim();
  const title = params.get("title")?.trim();
  const requestedDuration = Number(params.get("duration"));

  if (!artist || !title || artist.length > 200 || title.length > 200) {
    return NextResponse.json(
      { error: "artist and title are required" },
      { status: 400 }
    );
  }

  const lyrics = await getSongLyrics(
    artist,
    title,
    Number.isFinite(requestedDuration) && requestedDuration > 0
      ? requestedDuration
      : undefined
  );

  return NextResponse.json(lyrics, {
    headers: { "Cache-Control": "no-store" },
  });
}
