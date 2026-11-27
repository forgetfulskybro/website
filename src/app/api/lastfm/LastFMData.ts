/*
  Credit: https://github.com/vimfn/www
*/

import {
  LANYARD_API_URL,
  type LanyardResponse,
  type LanyardSpotify,
} from "@/lib/lanyard";
import { getAlbumCover } from "./SpotifyAlbum";

const LASTFM_API = "https://ws.audioscrobbler.com/2.0";
const LASTFM_USERNAME = "ForGetFulSkyBro";
const LASTFM_ENDPOINT = `${LASTFM_API}?method=user.getRecentTracks&api_key=${process.env.LASTFM_API_TOKEN}&format=json&user=${LASTFM_USERNAME}&limit=1`;
const LASTFM_PLACEHOLDER_COVER = "https://lastfm.freetls.fastly.net/i/u/300x300/2a96cbd8b46e442fc41c2b86b821562f.png";

type Boolean = "0" | "1";

interface Text<T = string> {
  "#text": T;
}

interface MusicBrainzID extends Text {
  mbid: string;
}

interface Image extends Text {
  size: "extralarge" | "large" | "medium" | "small";
}

interface TrackDate extends Text {
  uts: string;
}

interface RecentTrackAttributes {
  nowplaying: string;
}

interface RecentTrack {
  "@attr"?: RecentTrackAttributes;
  album: MusicBrainzID;
  artist: MusicBrainzID;
  date?: TrackDate;
  image: Image[];
  mbid: string;
  name: string;
  streamable: Boolean;
  url: string;
}

interface RecentTracksAttributes {
  page: string;
  perPage: string;
  total: string;
  totalPages: string;
}

interface RecentTracks {
  "@attr": RecentTracksAttributes;
  track: RecentTrack[];
}

interface LastFmResponse {
  recenttracks: RecentTracks;
}

type LastFmTag = {
  name?: string;
  url?: string;
};

interface LastFmTrackInfo {
  duration?: number;
  listeners?: number;
  playcount?: number;
  toptags?: {
    tag?: LastFmTag[] | LastFmTag;
  };
}

interface LastFmTrackInfoResponse {
  track?: LastFmTrackInfo;
}

export interface Response {
  artist?: string;
  cover?: string;
  date?: number;
  duration?: number;
  listeners?: number;
  playcount?: number;
  started?: Date | undefined;
  tags?: LastFmTag[];
  playing?: boolean;
  title?: string;
  lyrics?: string | null;
  syncLyrics?: { time: number; line: string }[] | null;
  url?: string;
  year?: number;
}

function capitalize(string: string) {
  return string.charAt(0).toUpperCase() + string.slice(1);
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

async function getLanyardSpotify(): Promise<LanyardSpotify | undefined> {
  const response = await fetchJson<LanyardResponse>(LANYARD_API_URL);
  const data = response?.data;

  if (
    !response?.success ||
    !data?.listening_to_spotify ||
    !data.spotify?.song ||
    !data.spotify?.artist
  ) {
    return;
  }

  return data.spotify;
}

function getLastFmCover(song?: RecentTrack) {
  if (!song?.image?.length) return;

  const image =
    song.image.find((entry) => entry.size === "extralarge") ??
    song.image[song.image.length - 1];
  const url = image?.["#text"];

  return url && url !== LASTFM_PLACEHOLDER_COVER ? url : undefined;
}

function getLanyardCover(url?: string) {
  if (!url) return;

  return url.startsWith("http") ? url : `https://${url}`;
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

export async function getLatestSong(): Promise<Response | undefined> {
  try {
    const [lastFm, spotify] = await Promise.all([
      fetchJson<LastFmResponse>(LASTFM_ENDPOINT),
      getLanyardSpotify(),
    ]);

    const song = lastFm?.recenttracks?.track?.[0];
    if (!song && !spotify) return;

    const title = spotify?.song ?? (song ? capitalize(song.name) : undefined);
    const artist =
      spotify?.artist ??
      (song?.artist?.["#text"] ? capitalize(song.artist["#text"]) : undefined);
    if (!title || !artist) return;

    let track: LastFmTrackInfo | undefined;
    if (song || spotify) {
      const trackQuery = new URLSearchParams({
        method: "track.getInfo",
        api_key: process.env.LASTFM_API_TOKEN || "",
        format: "json",
        artist,
        track: title,
      });
      const trackResponse = await fetchJson<LastFmTrackInfoResponse>(
        `${LASTFM_API}?${trackQuery.toString()}`
      );
      track = trackResponse?.track;
    }

    const lanyardDuration =
      spotify?.timestamps?.end && spotify.timestamps.start
        ? spotify.timestamps.end - spotify.timestamps.start
        : 0;
    const duration = lanyardDuration || Number(track?.duration) || 0;
    const date =
      !spotify && song?.date?.uts ? Number(song.date.uts) : undefined;
    const lastFmPlaying = Boolean(song) && !date;
    const playing = Boolean(spotify) || lastFmPlaying;
    const started =
      spotify?.timestamps?.start
        ? new Date(spotify.timestamps.start)
        : playing
        ? new Date()
        : undefined;
    const lyrics = await getSongLyrics(artist, title, duration);

    let cover = spotify
      ? getLanyardCover(spotify.album_art_url)
      : getLastFmCover(song);

    if (!cover) {
      try {
        const albumCover = await getAlbumCover(
          `track: ${title} artist: ${artist}`
        );
        cover = albumCover.coverArt?.url;
      } catch {
        cover = undefined;
      }
    }

    const rawTags = track?.toptags?.tag;
    const tags = Array.isArray(rawTags) ? rawTags : rawTags ? [rawTags] : [];

    return {
      title,
      artist,
      lyrics: lyrics.lyrics,
      syncLyrics: lyrics.syncLyrics,
      duration,
      listeners: Number(track?.listeners) || 0,
      playcount: Number(track?.playcount) || 0,
      tags,
      started,
      date,
      url: spotify?.track_id
        ? `https://open.spotify.com/track/${spotify.track_id}`
        : song?.url,
      cover,
      playing,
    };
  } catch (error) {
    console.error(error);
    return;
  }
}
