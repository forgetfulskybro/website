"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import useSWR from "swr";
import useSWRInfinite from "swr/infinite";
import { AnimatePresence, m } from "framer-motion";
import {
  Box,
  Button,
  Dialog,
  Divider,
  IconButton,
  Skeleton,
  Typography,
  useMediaQuery,
} from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import MusicNoteRoundedIcon from "@mui/icons-material/MusicNoteRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import { formatDistanceToNow, isYesterday } from "date-fns";
import type { Response } from "@/app/api/lastfm/LastFMData";
import type { PlayedSong } from "@/lib/music";
import { formatDuration } from "../Lyrics/utils";

const HISTORY_PAGE_SIZE = 25;

const SCROLLBAR_SX = {
  "&::-webkit-scrollbar": { width: "6px" },
  "&::-webkit-scrollbar-track": { background: "transparent" },
  "&::-webkit-scrollbar-thumb": {
    background: "linear-gradient(180deg, #9dbce8 0%, #9871bd 100%)",
    borderRadius: "999px",
  },
  scrollbarWidth: "thin",
  scrollbarColor: "#9dbce8 transparent",
};

const LINK_SX = {
  color: "inherit",
  textDecoration: "none",
  transition: "color 0.18s ease",
  "&:hover": { color: "var(--accent-text)" },
};

interface MusicHistoryProps {
  onClose: () => void;
  lastFMSongData: Partial<Response>;
}

interface HistoryPage {
  songs: PlayedSong[];
  nextCursor: string | null;
  hasMore: boolean;
}

interface LyricLine {
  time: number;
  text: string;
}

interface SongLyrics {
  lyrics: string | null;
  syncLyrics: string | null;
}

async function fetcher<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Request failed: ${response.status}`);

  return (await response.json()) as T;
}

function songKey(song: PlayedSong) {
  return `${song.trackId}:${song.playedAt}`;
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function relativeTime(playedAt: number) {
  try {
    const date = new Date(playedAt);

    return isYesterday(date)
      ? "Yesterday"
      : capitalize(formatDistanceToNow(date, { addSuffix: true }));
  } catch {
    return "";
  }
}

function livePlayedAt(song: Partial<Response>) {
  if (!song.started) return;

  const started =
    song.started instanceof Date
      ? song.started.getTime()
      : Date.parse(String(song.started));

  return Number.isNaN(started) ? undefined : started;
}

function toLiveSong(song: Partial<Response>): PlayedSong | undefined {
  if (!song.playing || !song.title || !song.artist) return;

  const playedAt = livePlayedAt(song);
  if (!playedAt) return;

  return {
    trackId: song.trackId || `${song.artist}-${song.title}`,
    title: song.title,
    artist: song.artist,
    album: song.album,
    cover: song.cover,
    url: song.url,
    duration: song.duration,
    playedAt,
  };
}

function collapseRepeats(songs: PlayedSong[]): PlayedSong[] {
  const collapsed: PlayedSong[] = [];

  for (const song of songs) {
    const previous = collapsed[collapsed.length - 1];
    if (previous && previous.trackId === song.trackId) continue;

    collapsed.push(song);
  }

  return collapsed;
}

const LINE_PATTERN = /^\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]\s*(.*)$/;

function parseSyncedLyrics(raw?: string | null): LyricLine[] {
  if (!raw) return [];

  const lines: LyricLine[] = [];

  for (const line of raw.split("\n")) {
    const match = line.match(LINE_PATTERN);
    if (!match) continue;

    const [, minutes, seconds, fraction, text] = match;

    const fractionValue = fraction
      ? Number(fraction.padEnd(2, "0").slice(0, 2)) / 100
      : 0;

    lines.push({
      time: Number(minutes) * 60 + Number(seconds) + fractionValue,
      text: text.trim(),
    });
  }

  lines.sort((a, b) => a.time - b.time);

  // Timestamped lines without text mark instrumental passages, so keep one
  // marker per passage and render it as a music note between the lyrics.
  const kept = lines.filter(
    (line, index) =>
      line.text !== "" || index === 0 || lines[index - 1].text !== ""
  );

  // A trailing blank marker only marks the end of the file, so don't show a
  // music note after the last lyric line.
  if (kept.some((line) => line.text !== "")) {
    while (kept.length > 0 && kept[kept.length - 1].text === "") kept.pop();
  }

  return kept;
}

function SongRow({
  song,
  active,
  live,
  onSelect,
}: {
  song: PlayedSong;
  active: boolean;
  live: boolean;
  onSelect: () => void;
}) {
  return (
    <Box
      component="button"
      type="button"
      onClick={onSelect}
      aria-current={active ? "true" : undefined}
      sx={{
        display: "grid",
        gridTemplateColumns: "40px minmax(0, 1fr)",
        alignItems: "center",
        gap: 1.25,
        width: "100%",
        px: 0.75,
        py: "6px",
        mb: "2px",
        border: "none",
        appearance: "none",
        font: "inherit",
        textAlign: "left",
        color: "inherit",
        cursor: "pointer",
        borderRadius: "8px",
        backgroundColor: active ? "rgba(255, 255, 255, 0.07)" : "transparent",
        transition: "background-color 0.15s ease",
        "&:hover": {
          backgroundColor: "rgba(255, 255, 255, 0.045)",
        },
        "&:focus-visible": {
          outline: "2px solid rgba(255, 255, 255, 0.4)",
          outlineOffset: "-2px",
        },
      }}
    >
      <Box
        sx={{
          width: 40,
          height: 40,
          borderRadius: "4px",
          overflow: "hidden",
          backgroundColor: "rgba(255, 255, 255, 0.06)",
          flexShrink: 0,
        }}
      >
        <Box
          component="img"
          src={song.cover || "/music.png"}
          alt=""
          loading="lazy"
          sx={{
            display: "block",
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Box
          sx={{
            fontSize: "0.8rem",
            fontWeight: 500,
            color: "rgba(255,255,255,0.9)",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {song.title}
        </Box>
        <Box
          sx={{
            fontSize: "0.7rem",
            color: "rgba(255,255,255,0.48)",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {song.artist}
        </Box>
        <Box
          sx={{
            fontSize: "0.65rem",
            color: live ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.32)",
            fontWeight: live ? 500 : 400,
          }}
        >
          {live ? "Now playing" : relativeTime(song.playedAt)}
        </Box>
      </Box>

    </Box>
  );
}

function SkeletonRow() {
  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: "40px minmax(0, 1fr)",
        gap: 1.25,
        px: 0.75,
        py: "6px",
        mb: "2px",
      }}
    >
      <Skeleton
        variant="rounded"
        width={40}
        height={40}
        sx={{ bgcolor: "rgba(255, 255, 255, 0.06)", borderRadius: "4px" }}
      />
      <Box>
        <Skeleton
          variant="text"
          height={16}
          width="70%"
          sx={{ bgcolor: "rgba(255, 255, 255, 0.06)" }}
        />
        <Skeleton
          variant="text"
          height={13}
          width="47%"
          sx={{ bgcolor: "rgba(255, 255, 255, 0.05)" }}
        />
      </Box>
    </Box>
  );
}

export default function MusicHistory({
  onClose,
  lastFMSongData,
}: MusicHistoryProps) {
  const isMobile = useMediaQuery("(max-width: 869px)");
  const [selection, setSelection] = useState<PlayedSong | null>(null);
  const [retiredLiveSongs, setRetiredLiveSongs] = useState<PlayedSong[]>([]);
  const [isSynced, setIsSynced] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lyricsRef = useRef<HTMLDivElement>(null);
  const currentLineRef = useRef<HTMLSpanElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef(false);
  const autoSelectedRef = useRef(false);
  const previousLiveKeyRef = useRef<string | null>(null);
  const previousLiveSongRef = useRef<PlayedSong | null>(null);

  const getKey = (pageIndex: number, previousPage: HistoryPage | null) => {
    if (pageIndex === 0) return `/api/music/history?limit=${HISTORY_PAGE_SIZE}`;
    if (!previousPage?.hasMore || !previousPage.nextCursor) return null;

    return `/api/music/history?limit=${HISTORY_PAGE_SIZE}&cursor=${encodeURIComponent(
      previousPage.nextCursor
    )}`;
  };

  const { data: pages, error, size, setSize, isValidating } = useSWRInfinite<
    HistoryPage
  >(getKey, fetcher, {
    revalidateFirstPage: false,
    revalidateOnFocus: false,
    dedupingInterval: 30_000,
    persistSize: true,
  });

  useEffect(() => {
    if (!isValidating) loadingRef.current = false;
  }, [isValidating]);

  const rawSongs = useMemo(() => {
    const seen = new Set<string>();
    const collected: PlayedSong[] = [];

    for (const page of pages ?? []) {
      for (const song of page?.songs ?? []) {
        const key = songKey(song);
        if (seen.has(key)) continue;
        seen.add(key);
        collected.push(song);
      }
    }

    return collected;
  }, [pages]);

  const liveSong = useMemo(() => toLiveSong(lastFMSongData), [lastFMSongData]);
  const liveKey = liveSong ? songKey(liveSong) : null;

  const songs = useMemo(() => {
    const seen = new Set<string>();
    const collected: PlayedSong[] = [];

    // The retired now-playing tracks sit right below the current one until
    // the history endpoint has recorded them.
    for (const song of [liveSong, ...retiredLiveSongs, ...rawSongs]) {
      if (!song) continue;

      const key = songKey(song);
      if (seen.has(key)) continue;

      seen.add(key);
      collected.push(song);
    }

    return collapseRepeats(collected);
  }, [rawSongs, liveSong, retiredLiveSongs]);

  useEffect(() => {
    if (autoSelectedRef.current || selection || songs.length === 0) return;

    autoSelectedRef.current = true;
    setSelection(songs[0]);
  }, [songs, selection]);

  // When the current track changes, keep the old one in the list under the new
  // now-playing row and follow the new track if the open song was playing.
  useEffect(() => {
    const previousLiveKey = previousLiveKeyRef.current;
    const previousLiveSong = previousLiveSongRef.current;

    if (liveKey && liveSong) {
      previousLiveKeyRef.current = liveKey;
      previousLiveSongRef.current = liveSong;
    }

    if (!liveSong || !liveKey) return;

    if (previousLiveKey && previousLiveKey !== liveKey && previousLiveSong) {
      setRetiredLiveSongs((current) => [
        previousLiveSong,
        ...current.filter(
          (song) => songKey(song) !== songKey(previousLiveSong)
        ),
      ]);
    }

    if (!previousLiveKey || previousLiveKey === liveKey) return;

    setSelection((current) =>
      current && songKey(current) === previousLiveKey ? liveSong : current
    );
  }, [liveKey, liveSong]);

  const selected = useMemo(() => {
    if (!selection) return;

    const key = songKey(selection);
    return songs.find((song) => songKey(song) === key) ?? selection;
  }, [songs, selection]);

  const selectedKey = selected ? songKey(selected) : null;
  const selectedIsLive = Boolean(selectedKey && selectedKey === liveKey);

  const lastPage = pages?.[pages.length - 1];
  const hasMore = Boolean(lastPage?.hasMore);
  const loadingMore = isValidating && size > 1;

  useEffect(() => {
    const root = scrollRef.current;
    const target = sentinelRef.current;

    if (!root || !target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0]?.isIntersecting &&
          hasMore &&
          !isValidating &&
          !loadingRef.current
        ) {
          loadingRef.current = true;
          void setSize(size + 1);
        }
      },
      { root, rootMargin: "200px" }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasMore, isValidating, size, setSize]);

  const lyricsKey = selected
    ? `/api/music/lyrics?artist=${encodeURIComponent(
        selected.artist
      )}&title=${encodeURIComponent(selected.title)}${
        selected.duration ? `&duration=${Math.round(selected.duration)}` : ""
      }`
    : null;

  const { data: lyricsData, isLoading: lyricsLoading } = useSWR<SongLyrics>(
    lyricsKey,
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateIfStale: false,
      dedupingInterval: 10 * 60 * 1000,
    }
  );

  const parsedLyrics = useMemo(
    () => parseSyncedLyrics(lyricsData?.syncLyrics),
    [lyricsData?.syncLyrics]
  );

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!selectedIsLive) return;

    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [selectedIsLive]);

  const liveElapsedMs =
    selectedIsLive && liveSong ? Math.max(0, now - liveSong.playedAt) : 0;
  const liveProgress =
    selectedIsLive && liveSong?.duration
      ? Math.min(liveElapsedMs / liveSong.duration, 1)
      : 0;

  const activeLineIndex =
    selectedIsLive && parsedLyrics.length
      ? parsedLyrics.findIndex(
          (line, index) =>
            liveElapsedMs / 1000 >= line.time &&
            (index === parsedLyrics.length - 1 ||
              liveElapsedMs / 1000 < parsedLyrics[index + 1].time)
        )
      : -1;

  useEffect(() => {
    if (!isSynced || !selectedIsLive) return;
    if (
      !parsedLyrics.length ||
      !currentLineRef.current ||
      !lyricsRef.current
    ) {
      return;
    }

    const container = lyricsRef.current;
    const current = currentLineRef.current;

    container.scrollTo({
      top:
        current.offsetTop +
        current.offsetHeight / 2 -
        container.offsetHeight / 2,
      behavior: "smooth",
    });
  }, [
    activeLineIndex,
    parsedLyrics.length,
    isSynced,
    selectedKey,
    selectedIsLive,
  ]);

  useEffect(() => {
    if (!isSynced || !selectedIsLive) return;

    const timer = setTimeout(() => {
      const container = lyricsRef.current;
      const current = currentLineRef.current;

      if (!container || !current) return;

      container.scrollTo({
        top:
          current.offsetTop +
          current.offsetHeight / 2 -
          container.offsetHeight / 2,
        behavior: "smooth",
      });
    }, 320);

    return () => clearTimeout(timer);
  }, [selectedKey, isSynced, selectedIsLive]);

  const handleClose = () => {
    setSelection(null);
    onClose();
  };

  const loadMore = () => {
    if (!hasMore || isValidating || loadingRef.current) return;

    loadingRef.current = true;
    void setSize(size + 1);
  };

  const listVisible = !isMobile || !selection;
  const detailVisible = !isMobile || Boolean(selection);
  const emptyHistory = Boolean(pages) && songs.length === 0 && !isValidating;

  return (
    <Dialog
      open
      onClose={handleClose}
      fullScreen={isMobile}
      fullWidth
      maxWidth="md"
      sx={{
        "& .MuiDialog-paper": {
          height: { xs: "100dvh", sm: "min(76vh, 720px)" },
          maxHeight: "100dvh",
          width: "100%",
          overflow: "hidden",
          color: "#fff",
          backgroundColor: "rgba(23, 23, 23, 0.82)",
          backdropFilter: "blur(14px)",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          borderRadius: { xs: 0, sm: "16px" },
          boxShadow: "none",
          backgroundImage: "none",
        },
      }}
    >
      <m.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        style={{
          display: "flex",
          flexDirection: "column",
          height: "100%",
          minHeight: 0,
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
            flexShrink: 0,
            px: { xs: 2, md: 2.5 },
            py: 1.5,
          }}
        >
          <Typography
            sx={{
              fontSize: "0.95rem",
              fontWeight: 600,
              color: "#fff",
            }}
          >
            Listening history
          </Typography>
          <IconButton
            onClick={handleClose}
            aria-label="Close listening history"
            sx={{
              color: "rgba(255, 255, 255, 0.6)",
              "&:hover": {
                color: "#fff",
                backgroundColor: "rgba(255,255,255,0.06)",
              },
            }}
          >
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        </Box>

        <Divider sx={{ borderColor: "rgba(255, 255, 255, 0.08)" }} />

        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            flex: 1,
            minHeight: 0,
          }}
        >
          <Box
            sx={{
              display: listVisible ? "flex" : "none",
              flexDirection: "column",
              width: { xs: "100%", sm: 320 },
              flexShrink: 0,
              minHeight: 0,
              minWidth: 0,
              borderRight: {
                xs: "none",
                sm: "1px solid rgba(255, 255, 255, 0.08)",
              },
            }}
          >
            <Box
              ref={scrollRef}
              sx={{
                flex: 1,
                minHeight: 0,
                overflowY: "auto",
                px: { xs: 1, sm: 1.25 },
                py: 1,
                ...SCROLLBAR_SX,
              }}
            >
              {songs.map((song) => {
                const key = songKey(song);

                return (
                  <SongRow
                    key={key}
                    song={song}
                    active={key === selectedKey}
                    live={key === liveKey}
                    onSelect={() => setSelection(song)}
                  />
                );
              })}

              {!pages &&
                !error &&
                Array.from({ length: 7 }).map((_, index) => (
                  <SkeletonRow key={index} />
                ))}

              {error && !pages && songs.length === 0 && (
                <Box sx={{ px: 1.5, py: 3, textAlign: "center" }}>
                  <Typography
                    sx={{
                      fontSize: "0.8rem",
                      color: "rgba(255, 255, 255, 0.55)",
                      lineHeight: 1.6,
                    }}
                  >
                    Couldn&apos;t load the listening history right now.
                  </Typography>
                </Box>
              )}

              {emptyHistory && (
                <Box sx={{ px: 1.5, py: 4, textAlign: "center" }}>
                  <Typography
                    sx={{
                      fontSize: "0.86rem",
                      fontWeight: 600,
                      color: "rgba(255, 255, 255, 0.8)",
                    }}
                  >
                    No songs tracked yet
                  </Typography>
                  <Typography
                    sx={{
                      mt: 0.75,
                      fontSize: "0.76rem",
                      color: "rgba(255, 255, 255, 0.45)",
                      lineHeight: 1.6,
                    }}
                  >
                    Play something on Spotify and it will show up here.
                  </Typography>
                </Box>
              )}

              <Box ref={sentinelRef} sx={{ height: 1 }} />

              {hasMore && (
                <Box
                  sx={{
                    position: "sticky",
                    bottom: 0,
                    pt: 1.25,
                    pb: 0.5,
                    background:
                      "linear-gradient(180deg, rgba(23, 23, 23, 0) 0%, rgba(23, 23, 23, 0.92) 40%)",
                  }}
                >
                  {loadingMore ? (
                    <Typography
                      sx={{
                        textAlign: "center",
                        fontSize: "0.68rem",
                        color: "rgba(255, 255, 255, 0.35)",
                      }}
                    >
                      Loading older songs…
                    </Typography>
                  ) : (
                    <Button
                      type="button"
                      size="small"
                      onClick={loadMore}
                      fullWidth
                      sx={{
                        minHeight: 26,
                        py: 0.25,
                        fontSize: "0.68rem",
                        textTransform: "none",
                        color: "rgba(255, 255, 255, 0.42)",
                        "&:hover": {
                          color: "#fff",
                          backgroundColor: "transparent",
                        },
                      }}
                    >
                      Load older songs
                    </Button>
                  )}
                </Box>
              )}
            </Box>
          </Box>

          <Box
            sx={{
              display: detailVisible ? "flex" : "none",
              flexDirection: "column",
              flex: 1,
              minWidth: 0,
              minHeight: 0,
              overflow: "hidden",
              p: { xs: 2, md: 3 },
            }}
          >
            {selected ? (
              <>
                <AnimatePresence mode="wait">
                  <m.div
                    key={`${selectedKey}-info`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24, ease: "easeOut" }}
                    style={{ flexShrink: 0 }}
                  >
                    {isMobile && (
                    <Button
                      type="button"
                      onClick={() => setSelection(null)}
                      startIcon={<ArrowBackRoundedIcon sx={{ fontSize: 15 }} />}
                      sx={{
                        mb: 1.5,
                        px: 0,
                        py: 0.25,
                        minWidth: 0,
                        fontSize: "0.72rem",
                        textTransform: "none",
                        color: "rgba(255, 255, 255, 0.55)",
                        "&:hover": {
                          color: "#fff",
                          backgroundColor: "transparent",
                        },
                      }}
                    >
                      All songs
                    </Button>
                  )}

                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: { xs: 2, md: 2.5 },
                    }}
                  >
                    <Box
                      sx={{
                        width: { xs: 96, sm: 128, md: 150 },
                        height: { xs: 96, sm: 128, md: 150 },
                        flexShrink: 0,
                        borderRadius: { xs: "8px", md: "10px" },
                        overflow: "hidden",
                        border: "1px solid rgba(255, 255, 255, 0.08)",
                        backgroundColor: "rgba(255, 255, 255, 0.05)",
                      }}
                    >
                      <m.img
                        src={selected.cover || "/music.png"}
                        alt={`${selected.title} cover`}
                        initial={{ opacity: 0, scale: 0.86 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.3, ease: "easeOut" }}
                        style={{
                          display: "block",
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                        }}
                      />
                    </Box>

                    <m.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.3,
                        delay: 0.05,
                        ease: "easeOut",
                      }}
                      style={{ flex: 1, minWidth: 0 }}
                    >
                      <Box
                        component="a"
                        href={selected.url || undefined}
                        target={selected.url ? "_blank" : undefined}
                        rel="noreferrer"
                        sx={{
                          display: "block",
                          fontSize: { xs: "1rem", md: "1.3rem" },
                          fontWeight: 600,
                          lineHeight: 1.25,
                          overflowWrap: "anywhere",
                          ...LINK_SX,
                          color: "#fff",
                        }}
                      >
                        {selected.title}
                      </Box>

                      <Typography
                        sx={{
                          mt: 0.5,
                          fontSize: "0.86rem",
                          color: "rgba(255, 255, 255, 0.68)",
                        }}
                      >
                        {selected.artist}
                      </Typography>

                      {selected.album && (
                        <Typography
                          sx={{
                            mt: 0.25,
                            fontSize: "0.72rem",
                            color: "rgba(255, 255, 255, 0.4)",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {selected.album}
                        </Typography>
                      )}

                      <Typography
                        component="div"
                        sx={{
                          mt: 1,
                          fontSize: "0.7rem",
                          color: selectedIsLive
                            ? "rgba(255, 255, 255, 0.82)"
                            : "rgba(255, 255, 255, 0.45)",
                        }}
                      >
                        {selectedIsLive
                          ? "Now playing"
                          : `Played ${relativeTime(selected.playedAt)}`}
                      </Typography>

                      {selected.url && !selectedIsLive && (
                        <Box
                          component="a"
                          href={selected.url}
                          target="_blank"
                          rel="noreferrer"
                          sx={{
                            ...LINK_SX,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 0.4,
                            mt: 0.75,
                            fontSize: "0.7rem",
                            color: "rgba(255, 255, 255, 0.5)",
                            textDecoration: "underline",
                            textUnderlineOffset: "3px",
                          }}
                        >
                          Spotify
                          <OpenInNewRoundedIcon sx={{ fontSize: 12 }} />
                        </Box>
                      )}
                    </m.div>
                  </Box>

                  {selectedIsLive && (
                    <m.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.3,
                        delay: 0.1,
                        ease: "easeOut",
                      }}
                    >
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 1.25,
                          mt: 1.75,
                        }}
                      >
                      <Typography
                        sx={{
                          fontSize: "0.7rem",
                          color: "rgba(255, 255, 255, 0.55)",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {formatDuration(liveElapsedMs)}
                      </Typography>
                      <Box
                        sx={{
                          position: "relative",
                          flex: 1,
                          height: 4,
                          borderRadius: "2px",
                          backgroundColor: "rgba(255, 255, 255, 0.12)",
                          overflow: "hidden",
                        }}
                      >
                        <m.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: liveProgress }}
                          transition={{ duration: 0.9, ease: "linear" }}
                          style={{
                            position: "absolute",
                            top: 0,
                            left: 0,
                            width: "100%",
                            height: "100%",
                            borderRadius: "2px",
                            backgroundColor: "rgba(255, 255, 255, 0.82)",
                            transformOrigin: "left",
                          }}
                        />
                      </Box>
                      <Typography
                        sx={{
                          fontSize: "0.7rem",
                          color: "rgba(255, 255, 255, 0.55)",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {formatDuration(liveSong?.duration)}
                      </Typography>
                      </Box>
                    </m.div>
                  )}
                  </m.div>
                </AnimatePresence>

                <Divider
                  sx={{
                    my: { xs: 1.5, md: 2 },
                    flexShrink: 0,
                    borderColor: "rgba(255, 255, 255, 0.08)",
                  }}
                />

                <AnimatePresence mode="wait">
                  <m.div
                    key={`${selectedKey}-lyrics`}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.24, ease: "easeOut" }}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      flex: 1,
                      minHeight: 0,
                    }}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 1,
                        flexShrink: 0,
                        mb: 0.75,
                      }}
                    >
                  <Typography
                    sx={{
                      fontSize: "0.68rem",
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      color: "rgba(255, 255, 255, 0.38)",
                    }}
                  >
                    Lyrics
                  </Typography>

                  {selectedIsLive && parsedLyrics.length > 0 && (
                    <Button
                      type="button"
                      variant="contained"
                      size="small"
                      onClick={() => setIsSynced((previous) => !previous)}
                      sx={{
                        minWidth: 64,
                        px: 1.25,
                        py: 0.25,
                        borderRadius: "20px",
                        backgroundColor: "rgba(255, 255, 255, 0.9)",
                        color: "#18181c",
                        boxShadow: "none",
                        textTransform: "none",
                        fontSize: "0.68rem",
                        fontWeight: 600,
                        "&:hover": {
                          backgroundColor: "#fff",
                          boxShadow: "none",
                        },
                      }}
                    >
                      {isSynced ? "Pause sync" : "Sync"}
                    </Button>
                  )}
                </Box>

                <Box
                  ref={lyricsRef}
                  sx={{
                    position: "relative",
                    flex: 1,
                    minHeight: 0,
                    overflowY: "auto",
                    pr: 0.5,
                    ...SCROLLBAR_SX,
                  }}
                >
                  {lyricsLoading ? (
                    Array.from({ length: 8 }).map((_, index) => (
                      <Skeleton
                        key={index}
                        variant="text"
                        height={20}
                        width={`${62 + ((index * 13) % 32)}%`}
                        sx={{ bgcolor: "rgba(255, 255, 255, 0.05)" }}
                      />
                    ))
                  ) : parsedLyrics.length > 0 ? (
                    parsedLyrics.map((line, index) => {
                      const active =
                        selectedIsLive && index === activeLineIndex;

                      if (!line.text) {
                        return (
                          <Box
                            component="span"
                            key={`${line.time}-instrumental`}
                            ref={active ? currentLineRef : undefined}
                            title="Instrumental"
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              width: "100%",
                              px: active ? 1 : 0,
                              py: "4px",
                              my: "2px",
                              borderRadius: "4px",
                              color: active
                                ? "#18181c"
                                : "rgba(255, 255, 255, 0.35)",
                              backgroundColor: active
                                ? "rgba(255, 255, 255, 0.9)"
                                : "transparent",
                              transition:
                                "color 0.18s ease, background-color 0.18s ease, padding 0.18s ease",
                            }}
                          >
                            <MusicNoteRoundedIcon sx={{ fontSize: 16 }} />
                          </Box>
                        );
                      }

                      return (
                        <Box
                          component="span"
                          key={`${line.time}-${line.text}`}
                          ref={active ? currentLineRef : undefined}
                          sx={{
                            display: "block",
                            px: active ? 1 : 0,
                            py: active ? "4px" : "2px",
                            my: "1px",
                            borderRadius: "4px",
                            fontSize: active ? "0.95rem" : "0.85rem",
                            lineHeight: 1.6,
                            fontWeight: active ? 600 : 400,
                            color: active
                              ? "#18181c"
                              : "rgba(255, 255, 255, 0.62)",
                            backgroundColor: active
                              ? "rgba(255, 255, 255, 0.9)"
                              : "transparent",
                            transition:
                              "color 0.18s ease, background-color 0.18s ease",
                          }}
                        >
                          {line.text}
                        </Box>
                      );
                    })
                  ) : lyricsData?.lyrics ? (
                    <Typography
                      sx={{
                        fontSize: "0.85rem",
                        lineHeight: 1.7,
                        color: "rgba(255, 255, 255, 0.72)",
                        whiteSpace: "pre-line",
                      }}
                    >
                      {lyricsData.lyrics}
                    </Typography>
                  ) : (
                    <Typography
                      sx={{
                        fontSize: "0.82rem",
                        fontStyle: "italic",
                        color: "rgba(255, 255, 255, 0.38)",
                      }}
                    >
                      No lyrics found for this song.
                    </Typography>
                  )}
                  </Box>
                  </m.div>
                </AnimatePresence>
              </>
            ) : (
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 1.25,
                  flex: 1,
                  minHeight: 0,
                  textAlign: "center",
                }}
              >
                <Image src="/music.png" alt="" width={88} height={88} />
                <Typography sx={{ fontWeight: 600, color: "#fff" }}>
                  Pick a song
                </Typography>
                <Typography
                  sx={{
                    maxWidth: 260,
                    fontSize: "0.8rem",
                    lineHeight: 1.6,
                    color: "rgba(255, 255, 255, 0.45)",
                  }}
                >
                  Select a track on the left to see its cover, details and
                  lyrics.
                </Typography>
              </Box>
            )}
          </Box>
        </Box>
      </m.div>
    </Dialog>
  );
}
