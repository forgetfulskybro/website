/*
  Credit: https://github.com/vimfn/www
*/

import { NextResponse } from "next/server";
import { getLatestSong } from "./LastFMData";

export const runtime = "nodejs";

export async function GET() {
  const song = await getLatestSong();
  return song
    ? NextResponse.json(song)
    : new Response(undefined, { status: 500 });
}

export const dynamic = "force-dynamic";
