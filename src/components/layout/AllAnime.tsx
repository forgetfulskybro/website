"use client";
import { AnimeEntry, getAnimeStatusLabel } from "@/lib/anilist";
import { AnimeCards } from "./AnimeCards";
import { AnimatePresence, m } from "framer-motion";
import React, { useEffect, useMemo, useRef, useState } from "react";

interface AnimeProps {
  anime: AnimeEntry[];
}

const UNFINISHED_STATUSES = new Set([
  "CURRENT",
  "REPEATING",
  "PAUSED",
  "DROPPED",
]);

const STATUS_ORDER = [
  "CURRENT",
  "REPEATING",
  "COMPLETED",
  "PLANNING",
  "PAUSED",
  "DROPPED",
];

const FORMAT_LABELS: Record<string, string> = {
  TV: "TV",
  TV_SHORT: "TV Short",
  MOVIE: "Movie",
  SPECIAL: "Special",
  OVA: "OVA",
  ONA: "ONA",
  MUSIC: "Music",
  ONE_SHOT: "One Shot",
};

function getFormatLabel(format: string): string {
  if (FORMAT_LABELS[format]) return FORMAT_LABELS[format];
  return format
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

interface DropdownOption {
  value: string;
  label: string;
}

interface FilterDropdownProps {
  label: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
}

function FilterDropdown({
  label,
  value,
  options,
  onChange,
}: FilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div className={`animeDropdown${open ? " open" : ""}`} ref={rootRef}>
      <button
        type="button"
        className="animeDropdownTrigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span className="animeDropdownValue">{selected?.label}</span>
        <m.span
          className="animeDropdownChevron"
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.1, ease: "easeOut" }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </m.span>
      </button>

      <AnimatePresence>
        {open && (
          <m.div
            className="animeDropdownMenu"
            role="listbox"
            aria-label={label}
            initial={{ opacity: 0, y: -6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
          >
            {options.map((option, index) => {
              const active = option.value === value;
              return (
                <m.button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={`animeDropdownOption${active ? " active" : ""}`}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: Math.min(index, 8) * 0.018,
                    duration: 0.14,
                    ease: "easeOut",
                  }}
                  onClick={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                >
                  <span className="animeDropdownOptionLabel">{option.label}</span>
                  {active && (
                    <svg
                      className="animeDropdownCheck"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path d="m5 12.5 4.5 4.5L19 7.5" />
                    </svg>
                  )}
                </m.button>
              );
            })}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export const AllAnime: React.FC<AnimeProps> = ({ anime }) => {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [formatFilter, setFormatFilter] = useState("ALL");
  const [genreFilter, setGenreFilter] = useState("ALL");

  const completed = anime.filter((entry) => entry.status === "COMPLETED").length;
  const unfinished = anime.filter(
    (entry) => entry.status && UNFINISHED_STATUSES.has(entry.status)
  ).length;
  const planned = anime.filter((entry) => entry.status === "PLANNING").length;
  const episodesWatched = anime.reduce(
    (total, entry) => total + (entry.progress || 0),
    0
  );

  const summary = [
    { label: "Completed", value: completed.toLocaleString("en-US") },
    { label: "Unfinished", value: unfinished.toLocaleString("en-US") },
    { label: "Planned", value: planned.toLocaleString("en-US") },
    {
      label: "Episodes watched",
      value: episodesWatched.toLocaleString("en-US"),
    },
  ];

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const entry of anime) {
      if (!entry.status) continue;
      counts[entry.status] = (counts[entry.status] ?? 0) + 1;
    }
    return counts;
  }, [anime]);

  const statusOptions = useMemo(() => {
    const known = STATUS_ORDER.filter((status) => statusCounts[status] > 0);
    const extra = Object.keys(statusCounts).filter(
      (status) => !STATUS_ORDER.includes(status)
    );
    return [...known, ...extra];
  }, [statusCounts]);

  const formatOptions = useMemo(() => {
    const formats = new Set<string>();
    for (const entry of anime) {
      if (entry.format) formats.add(entry.format);
    }
    return Array.from(formats).sort((a, b) =>
      getFormatLabel(a).localeCompare(getFormatLabel(b))
    );
  }, [anime]);

  const genreOptions = useMemo(() => {
    const genres = new Set<string>();
    for (const entry of anime) {
      for (const genre of entry.genres) genres.add(genre);
    }
    return Array.from(genres).sort((a, b) => a.localeCompare(b));
  }, [anime]);

  const hasActiveFilters =
    query.trim() !== "" ||
    statusFilter !== "ALL" ||
    formatFilter !== "ALL" ||
    genreFilter !== "ALL";

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return anime.filter((entry) => {
      if (statusFilter !== "ALL" && entry.status !== statusFilter) {
        return false;
      }
      if (formatFilter !== "ALL" && entry.format !== formatFilter) {
        return false;
      }
      if (genreFilter !== "ALL" && !entry.genres.includes(genreFilter)) {
        return false;
      }
      if (needle) {
        const inTitle = entry.title.toLowerCase().includes(needle);
        const inGenres = entry.genres.some((genre) =>
          genre.toLowerCase().includes(needle)
        );
        if (!inTitle && !inGenres) return false;
      }
      return true;
    });
  }, [anime, query, statusFilter, formatFilter, genreFilter]);

  const clearFilters = () => {
    setQuery("");
    setStatusFilter("ALL");
    setFormatFilter("ALL");
    setGenreFilter("ALL");
  };

  return (
    <>
      <section className="animeTop" aria-label="Anime overview and filters">
        <div className="animeTopHead">
          <div className="animeTopHeading">
            <h1 className="animeTopTitle">Anime</h1>
            <p className="animeTopSubtitle">
              {anime.length.toLocaleString("en-US")} titles tracked
            </p>
          </div>
          <div className="animeTopStats">
            {summary.map((item) => (
              <div className="animeTopStat" key={item.label}>
                <span className="animeTopStatValue">{item.value}</span>
                <span className="animeTopStatLabel">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="animeFilterBar">
          <div className="animeSearchBox">
            <svg
              className="animeSearchIcon"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search"
              className="animeSearchInput"
              placeholder="Search anime or genre..."
              aria-label="Search anime"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <FilterDropdown
            label="Filter by format"
            value={formatFilter}
            options={[
              { value: "ALL", label: "All formats" },
              ...formatOptions.map((format) => ({
                value: format,
                label: getFormatLabel(format),
              })),
            ]}
            onChange={setFormatFilter}
          />
          <FilterDropdown
            label="Filter by genre"
            value={genreFilter}
            options={[
              { value: "ALL", label: "All genres" },
              ...genreOptions.map((genre) => ({
                value: genre,
                label: genre,
              })),
            ]}
            onChange={setGenreFilter}
          />
        </div>

        <div
          className="animeStatusTabs"
          role="group"
          aria-label="Filter by status"
        >
          <button
            type="button"
            className={`animeStatusTab${statusFilter === "ALL" ? " active" : ""}`}
            aria-pressed={statusFilter === "ALL"}
            onClick={() => setStatusFilter("ALL")}
          >
            All
            <span className="animeStatusTabCount">{anime.length}</span>
          </button>
          {statusOptions.map((status) => (
            <button
              type="button"
              key={status}
              className={`animeStatusTab${statusFilter === status ? " active" : ""}`}
              aria-pressed={statusFilter === status}
              onClick={() => setStatusFilter(status)}
            >
              {getAnimeStatusLabel(status)}
              <span className="animeStatusTabCount">{statusCounts[status]}</span>
            </button>
          ))}
        </div>

        <div className="animeFilterFoot">
          <span>
            Showing {filtered.length.toLocaleString("en-US")} of{" "}
            {anime.length.toLocaleString("en-US")}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              className="animeFilterClear"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      <div
        style={{ fontSize: 14 }}
        className="animeGrid flexGrid boxes"
      >
        {filtered.length > 0 ? (
          <AnimeCards anime={filtered} variant="full" />
        ) : (
          <div className="animeEmpty">
            <p>No anime match these filters.</p>
            <button
              type="button"
              className="animeFilterClear"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          </div>
        )}
      </div>
    </>
  );
};
