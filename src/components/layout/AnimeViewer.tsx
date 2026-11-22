"use client";
import {
  AnimeEntry,
  getAnimeEpisodesRemaining,
  getAnimeMediaStatusLabel,
  getAnimeProgressLabel,
  getAnimeProgressPercent,
  getAnimeStatusLabel,
  isAnimeMovie,
} from "@/lib/anilist";
import { Dialog } from "@mui/material";
import { m } from "framer-motion";
import Image from "next/image";
import React from "react";

interface AnimeViewerProps {
  entry: AnimeEntry | null;
  open: boolean;
  onClose: () => void;
}

export default function AnimeViewer({
  entry,
  open,
  onClose,
}: AnimeViewerProps) {
  if (!entry) return null;

  const details = [entry.format, entry.seasonYear].filter(Boolean).join(" · ");
  const movie = isAnimeMovie(entry);
  const progressLabel = getAnimeProgressLabel(entry);
  const progressPercent = getAnimeProgressPercent(entry);
  const remaining = getAnimeEpisodesRemaining(entry);

  const stats: { label: string; value: string | null }[] = [
    {
      label: "Episodes",
      value: !movie && entry.episodes ? `${entry.episodes}` : null,
    },
    {
      label: "AniList score",
      value: entry.averageScore ? `${entry.averageScore}%` : null,
    },
    {
      label: movie ? "Runtime" : "Episode length",
      value: entry.duration ? `${entry.duration} min` : null,
    },
    {
      label: "Rewatches",
      value: entry.repeat > 0 ? `${entry.repeat}` : null,
    },
    { label: "Started", value: entry.startedAt },
    { label: "Finished", value: entry.completedAt },
    {
      label: "Airing status",
      value: entry.mediaStatus
        ? getAnimeMediaStatusLabel(entry.mediaStatus)
        : null,
    },
  ];

  const visibleStats = stats.filter(
    (stat): stat is { label: string; value: string } => Boolean(stat.value)
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      sx={{
        "& .MuiDialog-paper": {
          backgroundColor: "rgba(23, 23, 23, 0.82)",
          backdropFilter: "blur(14px)",
          borderRadius: "16px",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          boxShadow: "none",
          color: "#fff",
          backgroundImage: "none",
        },
      }}
    >
      <m.div
        key={entry.id}
        className="animeViewer"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        <m.div
          className="animeViewerHeader"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.3 }}
        >
          <div className="animeViewerHeading">
            <h2 className="animeViewerTitle">{entry.title}</h2>
            <div className="animeViewerSubhead">
              <span
                className="animeStatusBadge"
                data-status={entry.status ?? "UNKNOWN"}
              >
                {getAnimeStatusLabel(entry.status)}
              </span>
              {!movie && (
                <span className="animeViewerProgressSummary">
                  {progressLabel}
                </span>
              )}
            </div>
          </div>
          <div className="animeViewerScore ratingRow" title="My Rating">
            {entry.score ? (
              <>
                <Image
                  src="/star.svg"
                  width={13}
                  height={13}
                  alt="Rating"
                  draggable={false}
                />
                <span>{entry.score}/10</span>
              </>
            ) : (
              <span>Not rated</span>
            )}
          </div>
        </m.div>

        <div className="animeViewerScroll">
          <div className="animeViewerTop">
            <m.div
              initial={{ opacity: 0, scale: 0.86 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.12, duration: 0.3 }}
              style={{ display: "flex", flexShrink: 0 }}
            >
              <Image
                className="animeViewerCover"
                src={entry.coverImage}
                width={170}
                height={255}
                alt={entry.title}
                draggable={false}
              />
            </m.div>

            <m.div
              className="animeViewerInfo"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18, duration: 0.3 }}
            >
              {details && <div className="animeViewerMeta">{details}</div>}

              {!movie && (
                <div className="animeViewerProgress">
                  <div className="animeViewerProgressHead">
                    <span>Watch progress</span>
                    <strong>{progressPercent}%</strong>
                  </div>
                  <div
                    className="animeProgressTrack animeViewerProgressTrack"
                    role="progressbar"
                    aria-label={`${entry.title} watch progress`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progressPercent}
                  >
                    <span
                      className="animeProgressFill"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  <div className="animeViewerProgressFoot">
                    <span>{progressLabel}</span>
                    {remaining && <span>{remaining}</span>}
                  </div>
                </div>
              )}

              {visibleStats.length > 0 && (
                <div className="animeViewerStats">
                  {visibleStats.map((stat) => (
                    <div className="animeViewerStat" key={stat.label}>
                      <span className="animeViewerStatLabel">
                        {stat.label}
                      </span>
                      <span className="animeViewerStatValue">
                        {stat.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </m.div>
          </div>

          {entry.description && (
            <m.div
              className="animeViewerSynopsis"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.24, duration: 0.3 }}
            >
              <div className="animeViewerMetaLabel">Synopsis</div>
              <p className="animeViewerDesc">{entry.description}</p>
            </m.div>
          )}

          {entry.genres.length > 0 && (
            <m.div
              className="animeViewerGenres"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.3 }}
            >
              <span className="animeViewerLabel">Genres</span>
              {entry.genres.map((genre) => (
                <span key={genre} className="animeTag">
                  {genre}
                </span>
              ))}
            </m.div>
          )}
        </div>

        <m.div
          className="animeViewerFooter"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.36, duration: 0.3 }}
        >
          <a
            className="animeViewerButton"
            href={entry.siteUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            View on AniList
          </a>
          <button
            type="button"
            className="animeViewerButton"
            onClick={onClose}
          >
            Close
          </button>
        </m.div>
      </m.div>
    </Dialog>
  );
}
