import { NextRequest, NextResponse } from "next/server";
import { getPlayedSongsPage } from "@/lib/music";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = new URL(request.url).searchParams;
  const cursor = params.get("cursor") ?? undefined;
  const requestedLimit = Number(params.get("limit") ?? "25");

  if (cursor && cursor.length > 512) {
    return NextResponse.json({ error: "Invalid cursor" }, { status: 400 });
  }

  const page = await getPlayedSongsPage({
    limit: Number.isFinite(requestedLimit) ? requestedLimit : 25,
    cursor,
  });

  return NextResponse.json(page, {
    headers: { "Cache-Control": "no-store" },
  });
}
