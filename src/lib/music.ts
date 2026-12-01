import { and, filter } from "@vanta-dev/node";
import { flushVanta, vanta } from "@/components/Vanta";
import {
  LANYARD_API_URL,
  type LanyardResponse,
  type LanyardSpotify,
} from "./lanyard";

const SONG_EVENT = "song_played";
const RECORDED_TTL = 6 * 60 * 60 * 1000;
const recordedKeys = new Map<string, number>();

export interface PlayedSong {
  trackId: string;
  title: string;
  artist: string;
  album?: string;
  cover?: string;
  url?: string;
  duration?: number;
  playedAt: number;
}

function normalizeCover(url?: string) {
  if (!url) return;

  return url.startsWith("http") ? url : `https://${url}`;
}

function fromSpotify(spotify: LanyardSpotify): PlayedSong {
  const playedAt = spotify.timestamps?.start ?? Date.now();
  const end = spotify.timestamps?.end;

  return {
    trackId: spotify.track_id,
    title: spotify.song,
    artist: spotify.artist,
    album: spotify.album || undefined,
    cover: normalizeCover(spotify.album_art_url),
    url: spotify.track_id
      ? `https://open.spotify.com/track/${spotify.track_id}`
      : undefined,
    duration: end && end > playedAt ? end - playedAt : undefined,
    playedAt,
  };
}

export async function getNowPlayingSong(): Promise<PlayedSong | undefined> {
  try {
    const response = await fetch(LANYARD_API_URL, { cache: "no-store" });
    if (!response.ok) return;

    const payload = (await response.json()) as LanyardResponse;
    const spotify = payload.data?.spotify;

    if (
      !payload.success ||
      !payload.data?.listening_to_spotify ||
      !spotify?.song ||
      !spotify?.artist
    ) {
      return;
    }

    return fromSpotify(spotify);
  } catch {
    return;
  }
}

function songKey(song: PlayedSong) {
  return `${song.trackId}:${song.playedAt}`;
}

function wasRecentlyRecorded(key: string) {
  const recordedAt = recordedKeys.get(key);
  if (!recordedAt) return false;

  if (Date.now() - recordedAt > RECORDED_TTL) {
    recordedKeys.delete(key);
    return false;
  }

  return true;
}

function rememberRecorded(key: string) {
  recordedKeys.set(key, Date.now());

  const cutoff = Date.now() - RECORDED_TTL;
  recordedKeys.forEach((recordedAt, recordedKey) => {
    if (recordedAt < cutoff) recordedKeys.delete(recordedKey);
  });
}

export async function recordPlayedSong(
  song: PlayedSong | undefined
): Promise<void> {
  if (!song || !process.env.VANTA) return;

  const key = songKey(song);
  if (wasRecentlyRecorded(key)) return;

  try {
    const existing = await vanta.count({
      filters: and(
        filter("type", "equals", SONG_EVENT),
        filter("data.key", "equals", key)
      ),
    });

    if (existing.count === 0) {
      await vanta.track({
        event: SONG_EVENT,
        source: "website",
        data: { ...song, key },
      });
      await flushVanta();
    }

    rememberRecorded(key);
  } catch (error) {
    console.error("Failed to record the played song in Vanta:", error);
  }
}

interface StoredEvent {
  id: string;
  timestamp: string;
  data?: Record<string, unknown>;
}

function toPlayedSong(event: StoredEvent): PlayedSong | undefined {
  const data = event.data;
  if (!data || typeof data.title !== "string" || typeof data.artist !== "string") {
    return;
  }

  const rawPlayedAt = data.playedAt;
  const parsedPlayedAt =
    typeof rawPlayedAt === "number"
      ? rawPlayedAt
      : typeof rawPlayedAt === "string"
      ? Date.parse(rawPlayedAt)
      : Date.parse(event.timestamp);

  return {
    trackId:
      typeof data.trackId === "string" && data.trackId
        ? data.trackId
        : event.id,
    title: data.title,
    artist: data.artist,
    album: typeof data.album === "string" ? data.album : undefined,
    cover: typeof data.cover === "string" ? data.cover : undefined,
    url: typeof data.url === "string" ? data.url : undefined,
    duration: typeof data.duration === "number" ? data.duration : undefined,
    playedAt: Number.isNaN(parsedPlayedAt) ? Date.now() : parsedPlayedAt,
  };
}

export async function getRecentlyPlayedSongs(
  limit = 1
): Promise<PlayedSong[]> {
  if (!process.env.VANTA) return [];

  try {
    const response = await vanta.queryEvents({
      filters: filter("type", "equals", SONG_EVENT),
      sort: [{ field: "timestamp", direction: "desc" }],
      pagination: { limit: Math.min(Math.max(limit, 1), 50) },
    });

    return response.data
      .map((event) => toPlayedSong(event))
      .filter((song): song is PlayedSong => Boolean(song));
  } catch (error) {
    console.error("Failed to read the played songs from Vanta:", error);
    return [];
  }
}
