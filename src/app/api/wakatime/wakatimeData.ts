const WAKATIME_API = "https://wakatime.com/api/v1/users/current";

export const WAKATIME_CACHE_TTL_MS = 10 * 60 * 1000;

type WakatimeAllTimeRes = {
  data?: {
    decimal?: number | string;
    total_seconds?: number;
  };
};

type WakatimeStatItemRaw = {
  name?: string;
  total_seconds?: number;
  percent?: number;
  text?: string;
};

type WakatimeStatsRes = {
  data?: {
    total_seconds?: number;
    daily_average?: number;
    best_day?: {
      date?: string;
      total_seconds?: number;
      text?: string;
    } | null;
    languages?: WakatimeStatItemRaw[];
    editors?: WakatimeStatItemRaw[];
    operating_systems?: WakatimeStatItemRaw[];
    projects?: WakatimeStatItemRaw[];
    categories?: WakatimeStatItemRaw[];
  };
};

type WakatimeTodayRes = {
  data?: {
    grand_total?: {
      total_seconds?: number;
    };
  };
};

export interface WakaStatItem {
  name: string;
  seconds: number;
  percent: number;
  text: string;
}

export interface WakaResponse {
  decimal: number;
  seconds: number;
  todaySeconds: number;
  weekSeconds: number;
  dailyAverageSeconds: number;
  bestDay: {
    date: string;
    seconds: number;
    text: string;
  } | null;
  languages: WakaStatItem[];
  editors: WakaStatItem[];
  operatingSystems: WakaStatItem[];
  projects: WakaStatItem[];
  categories: WakaStatItem[];
  updatedAt: number;
}

const FALLBACK: WakaResponse = {
  decimal: 1839,
  seconds: 6620411.302096,
  todaySeconds: 0,
  weekSeconds: 0,
  dailyAverageSeconds: 0,
  bestDay: null,
  languages: [],
  editors: [],
  operatingSystems: [],
  projects: [],
  categories: [],
  updatedAt: 0,
};

const toItems = (items?: WakatimeStatItemRaw[]): WakaStatItem[] =>
  (items ?? []).slice(0, 5).map((item) => ({
    name: item.name ?? "Unknown",
    seconds: Number(item.total_seconds) || 0,
    percent: Number(item.percent) || 0,
    text: item.text ?? "",
  }));

async function wakaFetch<T>(path: string): Promise<T> {
  const response = await fetch(`${WAKATIME_API}${path}`, {
    headers: {
      Authorization: `Basic ${Buffer.from(
        String(process.env.WAKATIME_API_KEY)
      ).toString("base64")}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(
      `There was an error while querying the WakaTime API: ${response.status} ${response.statusText}`
    );
  }

  return response.json() as Promise<T>;
}

async function fetchWakaData(): Promise<WakaResponse> {
  const [allTime, stats, today] = await Promise.all([
    wakaFetch<WakatimeAllTimeRes>("/all_time_since_today"),
    wakaFetch<WakatimeStatsRes>("/stats/last_7_days"),
    wakaFetch<WakatimeTodayRes>("/status_bar/today").catch(() => null),
  ]);

  if (!allTime.data || !stats.data) {
    throw new Error("WakaTime returned an incomplete response");
  }

  const bestDay = stats.data.best_day;

  return {
    decimal: Number(allTime.data.decimal) || 0,
    seconds: Number(allTime.data.total_seconds) || 0,
    todaySeconds: Number(today?.data?.grand_total?.total_seconds) || 0,
    weekSeconds: Number(stats.data.total_seconds) || 0,
    dailyAverageSeconds: Number(stats.data.daily_average) || 0,
    bestDay: bestDay?.date
      ? {
          date: bestDay.date,
          seconds: Number(bestDay.total_seconds) || 0,
          text: bestDay.text ?? "",
        }
      : null,
    languages: toItems(stats.data.languages),
    editors: toItems(stats.data.editors),
    operatingSystems: toItems(stats.data.operating_systems),
    projects: toItems(stats.data.projects),
    categories: toItems(stats.data.categories),
    updatedAt: Date.now(),
  };
}

let cache: { data: WakaResponse; cachedAt: number } | null = null;
let pending: Promise<WakaResponse | undefined> | null = null;

export async function wakaData(): Promise<WakaResponse | undefined> {
  if (cache && Date.now() - cache.cachedAt < WAKATIME_CACHE_TTL_MS) {
    return cache.data;
  }

  if (!pending) {
    pending = fetchWakaData()
      .then((data) => {
        cache = { data, cachedAt: Date.now() };
        return data;
      })
      .catch((error) => {
        console.error(error);
        return cache?.data ?? FALLBACK;
      })
      .finally(() => {
        pending = null;
      });
  }

  return pending;
}
