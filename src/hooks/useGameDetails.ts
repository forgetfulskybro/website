"use client";

import { useCallback, useEffect, useState } from "react";
import type { IgdbGame } from "@/lib/igdb";

const gameCache = new Map<number, IgdbGame>();
const pendingGames = new Map<number, Promise<IgdbGame>>();

async function requestGameDetails(id: number): Promise<IgdbGame> {
  const response = await fetch(`/api/games?id=${id}`);

  if (!response.ok) {
    throw new Error("Failed to load game details");
  }

  return (await response.json()) as IgdbGame;
}

function loadGameDetails(id: number, force = false): Promise<IgdbGame> {
  if (!force) {
    const cached = gameCache.get(id);
    if (cached) return Promise.resolve(cached);

    const pending = pendingGames.get(id);
    if (pending) return pending;
  }

  const request = requestGameDetails(id).then((game) => {
    gameCache.set(id, game);
    return game;
  });

  pendingGames.set(id, request);
  void request.then(
    () => {
      if (pendingGames.get(id) === request) pendingGames.delete(id);
    },
    () => {
      if (pendingGames.get(id) === request) pendingGames.delete(id);
    }
  );

  return request;
}

export function useGameDetails(
  gameId: number | null | undefined,
  enabled: boolean
) {
  const [details, setDetails] = useState<IgdbGame | null>(() =>
    enabled && gameId ? gameCache.get(gameId) ?? null : null
  );
  const [loading, setLoading] = useState<boolean>(() =>
    Boolean(enabled && gameId && !gameCache.get(gameId))
  );
  const [failedId, setFailedId] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled || !gameId) {
      setLoading(false);
      return;
    }

    const cached = gameCache.get(gameId);
    if (cached) {
      setDetails(cached);
      setLoading(false);
      setFailedId(null);
      return;
    }

    let cancelled = false;

    setDetails(null);
    setLoading(true);
    setFailedId(null);

    loadGameDetails(gameId, attempt > 0)
      .then((game) => {
        if (cancelled) return;
        setDetails(game);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setDetails(null);
        setLoading(false);
        setFailedId(gameId);
      });

    return () => {
      cancelled = true;
    };
  }, [gameId, enabled, attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  return {
    details: details && details.id === gameId ? details : null,
    loading,
    error: failedId === gameId,
    retry,
  };
}
