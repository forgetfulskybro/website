import { after } from "next/server";
import {
  getNowPlayingSong,
  getRecentlyPlayedSongs,
  recordPlayedSong,
  type PlayedSong,
} from "@/lib/music";

export interface Response {
  album?: string;
  artist?: string;
  cover?: string;
  date?: number;
  duration?: number;
  listeners?: number;
  playcount?: number;
  playing?: boolean;
  started?: Date | undefined;
  tags?: { name?: string; url?: string }[];
  title?: string;
  trackId?: string;
  url?: string;
  year?: number;
}

function toResponse(song: PlayedSong, playing: boolean): Response {
  return {
    album: song.album,
    artist: song.artist,
    cover: song.cover,
    date: playing ? undefined : Math.floor(song.playedAt / 1000),
    duration: song.duration,
    playing,
    started: playing ? new Date(song.playedAt) : undefined,
    title: song.title,
    trackId: song.trackId,
    url: song.url,
  };
}

export async function getLatestSong(): Promise<Response | undefined> {
  try {
    const nowPlaying = await getNowPlayingSong();

    if (nowPlaying) {
      after(() => recordPlayedSong(nowPlaying));

      return toResponse(nowPlaying, true);
    }

    const [lastPlayed] = await getRecentlyPlayedSongs(1);
    if (!lastPlayed) return;

    return toResponse(lastPlayed, false);
  } catch (error) {
    console.error(error);
    return;
  }
}
