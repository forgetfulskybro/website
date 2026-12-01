import { after } from "next/server";
import {
  getNowPlayingSong,
  getRecentlyPlayedSongs,
  recordPlayedSong,
  type PlayedSong,
} from "@/lib/music";

export interface Response {
  artist?: string;
  cover?: string;
  date?: number;
  duration?: number;
  listeners?: number;
  playcount?: number;
  started?: Date | undefined;
  tags?: { name?: string; url?: string }[];
  playing?: boolean;
  title?: string;
  lyrics?: string | null;
  syncLyrics?: { time: number; line: string }[] | null;
  url?: string;
  year?: number;
}

async function fetchJson<T>(url: string): Promise<T | undefined> {
  try {
    const response = await fetch(url, { cache: "no-store" });
    if (!response.ok) return;

    return (await response.json()) as T;
  } catch {
    return;
  }
}

async function getSongLyrics(
  artist: string,
  title: string,
  duration?: number
): Promise<Pick<Response, "lyrics" | "syncLyrics">> {
  let rawLyrics: any;
  const lyricsApi = process.env.LYRICS_API?.replace(/\/$/, "");
  const lyricsApiTwo = process.env.LYRICS_API_2?.replace(/\/$/, "");

  try {
    if (lyricsApiTwo && duration && duration > 0) {
      rawLyrics = await fetchJson(
        `${lyricsApiTwo}/api/get?artist_name=${encodeURIComponent(
          artist
        )}&track_name=${encodeURIComponent(title)}&duration=${
          duration / 1000
        }`
      );
    }

    const hasLyrics =
      rawLyrics?.plainLyrics || rawLyrics?.syncedLyrics || rawLyrics?.lyrics;

    if (lyricsApi && (!rawLyrics || rawLyrics.statusCode === 404 || !hasLyrics)) {
      rawLyrics = await fetchJson(
        `${lyricsApi}/api/lyrics?query=${encodeURIComponent(
          title
        )}&query=${encodeURIComponent(artist)}`
      );
    }
  } catch (error: any) {
    console.error("Lyrics API Error:", error.message);
  }

  const plainLyrics =
    typeof rawLyrics?.plainLyrics === "string" ? rawLyrics.plainLyrics : null;
  const fallbackLyrics =
    typeof rawLyrics?.lyrics === "string"
      ? rawLyrics.lyrics.includes(`Contributors${title} Lyrics`)
        ? rawLyrics.lyrics.split(`Contributors${title} Lyrics`)[1]
        : rawLyrics.lyrics
      : null;

  return {
    lyrics: plainLyrics || fallbackLyrics || null,
    syncLyrics:
      typeof rawLyrics?.syncedLyrics === "string"
        ? rawLyrics.syncedLyrics
        : null,
  };
}

function toResponse(song: PlayedSong, playing: boolean): Response {
  return {
    title: song.title,
    artist: song.artist,
    cover: song.cover,
    url: song.url,
    duration: song.duration,
    playing,
    date: playing ? undefined : Math.floor(song.playedAt / 1000),
    started: playing ? new Date(song.playedAt) : undefined,
  };
}

export async function getLatestSong(): Promise<Response | undefined> {
  try {
    const nowPlaying = await getNowPlayingSong();

    if (nowPlaying) {
      after(() => recordPlayedSong(nowPlaying));

      const lyrics = await getSongLyrics(
        nowPlaying.artist,
        nowPlaying.title,
        nowPlaying.duration
      );

      return {
        ...toResponse(nowPlaying, true),
        lyrics: lyrics.lyrics,
        syncLyrics: lyrics.syncLyrics,
      };
    }

    const [lastPlayed] = await getRecentlyPlayedSongs(1);
    if (!lastPlayed) return;

    const lyrics = await getSongLyrics(
      lastPlayed.artist,
      lastPlayed.title,
      lastPlayed.duration
    );

    return {
      ...toResponse(lastPlayed, false),
      lyrics: lyrics.lyrics,
      syncLyrics: lyrics.syncLyrics,
    };
  } catch (error) {
    console.error(error);
    return;
  }
}
