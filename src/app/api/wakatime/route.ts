import { NextResponse } from "next/server";
import { WAKATIME_CACHE_TTL_MS, wakaData } from "./wakatimeData";

export const runtime = "edge";

export async function GET() {
  const data = await wakaData();
  return data
    ? NextResponse.json(data, {
        headers: {
          "Cache-Control": `public, s-maxage=${Math.floor(
            WAKATIME_CACHE_TTL_MS / 1000
          )}, stale-while-revalidate=3600`,
        },
      })
    : new Response(undefined, { status: 500 });
}

export const dynamic = "force-dynamic";
