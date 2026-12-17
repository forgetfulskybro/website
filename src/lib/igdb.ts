const TWITCH_TOKEN_URL = "https://id.twitch.tv/oauth2/token";
const IGDB_GAMES_URL = "https://api.igdb.com/v4/games";

const TOKEN_REFRESH_MARGIN_MS = 60 * 1000;
const GAME_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const GAME_CACHE_LIMIT = 100;

const IGDB_GAME_FIELDS = [
  "name",
  "summary",
  "storyline",
  "first_release_date",
  "url",
  "rating",
  "rating_count",
  "aggregated_rating",
  "aggregated_rating_count",
  "genres.name",
  "themes.name",
  "game_modes.name",
  "player_perspectives.name",
  "platforms.name",
  "involved_companies.developer",
  "involved_companies.publisher",
  "involved_companies.company.name",
  "screenshots.image_id",
  "franchises.name",
  "game_type.type",
].join(",");

export interface IgdbGame {
  id: number;
  name: string;
  summary: string | null;
  storyline: string | null;
  releaseDate: string | null;
  igdbUrl: string | null;
  gameType: string | null;
  rating: number | null;
  ratingCount: number | null;
  aggregatedRating: number | null;
  aggregatedRatingCount: number | null;
  genres: string[];
  themes: string[];
  gameModes: string[];
  playerPerspectives: string[];
  platforms: string[];
  developers: string[];
  publishers: string[];
  franchises: string[];
  screenshotIds: string[];
}

interface NamedEntity {
  name?: string;
}

interface RawIgdbGame {
  id: number;
  name?: string;
  summary?: string;
  storyline?: string;
  first_release_date?: number;
  url?: string;
  rating?: number;
  rating_count?: number;
  aggregated_rating?: number;
  aggregated_rating_count?: number;
  genres?: NamedEntity[];
  themes?: NamedEntity[];
  game_modes?: NamedEntity[];
  player_perspectives?: NamedEntity[];
  platforms?: NamedEntity[];
  involved_companies?: {
    developer?: boolean;
    publisher?: boolean;
    company?: NamedEntity;
  }[];
  screenshots?: { image_id?: string }[];
  franchises?: NamedEntity[];
  game_type?: { type?: string };
}

interface TwitchTokenResponse {
  access_token?: string;
  expires_in?: number;
}

let tokenCache: { token: string; expiresAt: number } | null = null;
let tokenRequest: Promise<string> | null = null;

const gameCache = new Map<number, { cachedAt: number; game: IgdbGame }>();
const pendingGames = new Map<number, Promise<IgdbGame | null>>();

function getCredentials() {
  const clientId = process.env.TWITCH_ID?.trim();
  const clientSecret = process.env.TWITCH_SECRET?.trim();

  if (!clientId || !clientSecret) {
    throw new Error("IGDB credentials are not configured");
  }

  return { clientId, clientSecret };
}

export function isIgdbConfigured() {
  return Boolean(
    process.env.TWITCH_ID?.trim() && process.env.TWITCH_SECRET?.trim()
  );
}

async function requestToken(): Promise<string> {
  const { clientId, clientSecret } = getCredentials();
  const response = await fetch(TWITCH_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "client_credentials",
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Twitch token request failed with status ${response.status}`);
  }

  const payload = (await response.json()) as TwitchTokenResponse;
  if (!payload.access_token) {
    throw new Error("Twitch token response did not include an access token");
  }

  const lifetime =
    typeof payload.expires_in === "number"
      ? payload.expires_in * 1000
      : 60 * 60 * 1000;

  tokenCache = {
    token: payload.access_token,
    expiresAt: Date.now() + Math.max(lifetime - TOKEN_REFRESH_MARGIN_MS, 0),
  };

  return payload.access_token;
}

async function getToken(forceRefresh = false): Promise<string> {
  if (!forceRefresh && tokenCache && Date.now() < tokenCache.expiresAt) {
    return tokenCache.token;
  }

  if (tokenRequest) return tokenRequest;

  tokenRequest = requestToken();
  try {
    return await tokenRequest;
  } finally {
    tokenRequest = null;
  }
}

async function igdbRequest<T>(body: string): Promise<T> {
  const { clientId } = getCredentials();

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const token = await getToken(attempt > 0);
    const response = await fetch(IGDB_GAMES_URL, {
      method: "POST",
      headers: {
        "Client-ID": clientId,
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      body,
      cache: "no-store",
    });

    if (response.status === 401 && attempt === 0) {
      tokenCache = null;
      continue;
    }

    if (!response.ok) {
      throw new Error(`IGDB request failed with status ${response.status}`);
    }

    return (await response.json()) as T;
  }

  throw new Error("IGDB request could not be authorized");
}

function uniqueNames(values: (string | undefined)[]): string[] {
  return Array.from(
    new Set(
      values
        .map((value) => value?.trim())
        .filter((value): value is string => Boolean(value))
    )
  );
}

function entityNames(items?: NamedEntity[]): string[] {
  return uniqueNames((items ?? []).map((item) => item.name));
}

function toRating(value?: number): number | null {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.round(value)
    : null;
}

function toCount(value?: number): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? Math.round(value)
    : null;
}

function normalizePlatformName(name: string): string {
  if (name === "PC (Microsoft Windows)") return "PC";
  return name;
}

function toReleaseDate(timestamp?: number): string | null {
  if (typeof timestamp !== "number" || !Number.isFinite(timestamp)) return null;

  const date = new Date(timestamp * 1000);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

function toIgdbGame(raw: RawIgdbGame): IgdbGame {
  const companies = raw.involved_companies ?? [];

  const developers = uniqueNames(
    companies
      .filter((company) => company.developer)
      .map((company) => company.company?.name)
  );
  const publishers = uniqueNames(
    companies
      .filter((company) => company.publisher)
      .map((company) => company.company?.name)
  );

  const platforms = entityNames(raw.platforms)
    .map(normalizePlatformName)
    .sort((a, b) => a.localeCompare(b));

  return {
    id: raw.id,
    name: raw.name?.trim() || "Untitled",
    summary: raw.summary?.trim() || null,
    storyline: raw.storyline?.trim() || null,
    releaseDate: toReleaseDate(raw.first_release_date),
    igdbUrl: raw.url?.trim() || null,
    gameType: raw.game_type?.type?.trim() || null,
    rating: toRating(raw.rating),
    ratingCount: toCount(raw.rating_count),
    aggregatedRating: toRating(raw.aggregated_rating),
    aggregatedRatingCount: toCount(raw.aggregated_rating_count),
    genres: entityNames(raw.genres),
    themes: entityNames(raw.themes),
    gameModes: entityNames(raw.game_modes),
    playerPerspectives: entityNames(raw.player_perspectives),
    platforms,
    developers,
    publishers,
    franchises: entityNames(raw.franchises),
    screenshotIds: uniqueNames(
      (raw.screenshots ?? []).map((screenshot) => screenshot.image_id)
    ),
  };
}

export async function getIgdbGame(id: number): Promise<IgdbGame | null> {
  if (!Number.isInteger(id) || id <= 0) return null;

  const cached = gameCache.get(id);
  if (cached) {
    if (Date.now() - cached.cachedAt < GAME_CACHE_TTL_MS) {
      gameCache.delete(id);
      gameCache.set(id, cached);
      return cached.game;
    }
    gameCache.delete(id);
  }

  const pending = pendingGames.get(id);
  if (pending) return pending;

  const request = igdbRequest<RawIgdbGame[]>(
    `fields ${IGDB_GAME_FIELDS}; where id = ${id}; limit 1;`
  ).then((games): IgdbGame | null => {
    const game = games[0] ? toIgdbGame(games[0]) : null;
    if (!game) return null;

    gameCache.set(id, { cachedAt: Date.now(), game });
    if (gameCache.size > GAME_CACHE_LIMIT) {
      const oldestKey = gameCache.keys().next().value;
      if (oldestKey !== undefined) gameCache.delete(oldestKey);
    }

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
