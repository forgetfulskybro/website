export const LANYARD_USER_ID = "268843733317976066";
export const LANYARD_API_URL = `https://api.lanyard.rest/v1/users/${LANYARD_USER_ID}`;
export const LANYARD_SOCKET_URL = "wss://api.lanyard.rest/socket";

export interface LanyardSpotify {
  track_id: string;
  timestamps: {
    start: number;
    end: number;
  };
  song: string;
  artist: string;
  album: string;
  album_art_url: string;
}

export interface LanyardPresence {
  listening_to_spotify?: boolean;
  spotify?: LanyardSpotify | null;
  [key: string]: unknown;
}

export interface LanyardResponse {
  success: boolean;
  data?: LanyardPresence;
}
