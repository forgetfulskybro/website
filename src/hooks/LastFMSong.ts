"use client";
import type { Response } from "../app/api/lastfm/LastFMData";
import {
  LANYARD_SOCKET_URL,
  LANYARD_USER_ID,
  type LanyardPresence,
} from "@/lib/lanyard";
import { useEffect, useRef } from "react";
import useSWR from "swr";

async function fetcher<JSON = any>(
  input: RequestInfo,
  init?: RequestInit
): Promise<JSON> {
  const res = await fetch(input, init);
  return res.json();
}

function getPresence(payload: unknown): LanyardPresence | undefined {
  if (!payload || typeof payload !== "object") return;

  const direct = payload as LanyardPresence;
  if (
    "spotify" in direct ||
    "listening_to_spotify" in direct ||
    "discord_user" in direct
  ) {
    return direct;
  }

  const subscribed = (payload as Record<string, unknown>)[LANYARD_USER_ID];
  if (subscribed && typeof subscribed === "object") {
    return subscribed as LanyardPresence;
  }
}

function getTrackKey(presence: LanyardPresence) {
  const spotify = presence.spotify;
  if (!spotify || presence.listening_to_spotify === false) return null;

  return `${spotify.track_id}:${spotify.timestamps?.start ?? ""}`;
}

export function LastFMSong(): Partial<Response> {
  const { data, mutate } = useSWR<Response>("/api/lastfm", fetcher, {
    refreshInterval: 15000,
    revalidateOnFocus: true,
    revalidateOnReconnect: true,
    revalidateIfStale: true,
    dedupingInterval: 5000,
  });
  const lastTrackKey = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    let socket: WebSocket | undefined;
    let heartbeat: ReturnType<typeof setInterval> | undefined;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    const connect = () => {
      if (stopped) return;

      try {
        socket = new WebSocket(LANYARD_SOCKET_URL);
      } catch {
        reconnectTimer = setTimeout(connect, 5000);
        return;
      }

      socket.onmessage = (event) => {
        if (typeof event.data !== "string") return;

        let message: any;
        try {
          message = JSON.parse(event.data);
        } catch {
          return;
        }

        if (message.op === 1) {
          socket?.send(
            JSON.stringify({
              op: 2,
              d: { subscribe_to_id: LANYARD_USER_ID },
            })
          );

          if (heartbeat) clearInterval(heartbeat);
          heartbeat = setInterval(() => {
            if (socket?.readyState === WebSocket.OPEN) {
              socket.send(JSON.stringify({ op: 3 }));
            }
          }, message.d?.heartbeat_interval ?? 30000);
          return;
        }

        if (
          message.op === 0 &&
          (message.t === "INIT_STATE" || message.t === "PRESENCE_UPDATE")
        ) {
          const presence = getPresence(message.d);
          if (!presence) return;

          const trackKey = getTrackKey(presence);
          if (lastTrackKey.current !== trackKey) {
            lastTrackKey.current = trackKey;
            void mutate();
          }
        }
      };

      socket.onclose = () => {
        if (heartbeat) clearInterval(heartbeat);
        heartbeat = undefined;

        if (!stopped) {
          reconnectTimer = setTimeout(connect, 5000);
        }
      };

      socket.onerror = () => socket?.close();
    };

    connect();

    return () => {
      stopped = true;
      if (heartbeat) clearInterval(heartbeat);
      if (reconnectTimer) clearTimeout(reconnectTimer);

      if (socket) {
        socket.onclose = null;
        socket.close();
      }
    };
  }, [mutate]);

  useEffect(() => {
    const checkNewSong = async () => {
      const newData = await mutate();
      if (newData) {
        window.dispatchEvent(new Event("resetTime"));
      }
    };

    window.addEventListener("checkNewSong", checkNewSong);
    return () => {
      window.removeEventListener("checkNewSong", checkNewSong);
    };
  }, [mutate]);

  return data ?? {};
}
