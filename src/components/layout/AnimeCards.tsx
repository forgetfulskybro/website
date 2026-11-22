"use client";
import AnimeViewer from "./AnimeViewer";
import {
  AnimeEntry,
  getAnimeEpisodesRemaining,
  getAnimeProgressLabel,
  getAnimeProgressPercent,
  getAnimeStatusLabel,
  isAnimeMovie,
} from "@/lib/anilist";
import ToolTip from "@/components/ToolTip";
import Image from "next/image";
import React, { useState } from "react";

interface AnimeCardsProps {
  anime: AnimeEntry[];
  variant?: "compact" | "full";
}

const truncate = (text: string, max = 22) =>
  text.length > max ? `${text.slice(0, max)}..` : text;

const StatusBadge = ({ entry }: { entry: AnimeEntry }) => (
  <span className="animeStatusBadge" data-status={entry.status ?? "UNKNOWN"}>
    {getAnimeStatusLabel(entry.status)}
  </span>
);

const ProgressTrack = ({ entry }: { entry: AnimeEntry }) => {
  const percent = getAnimeProgressPercent(entry);

  return (
    <div
      className="animeProgressTrack"
      role="progressbar"
      aria-label={`${entry.title} watch progress`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <span className="animeProgressFill" style={{ width: `${percent}%` }} />
    </div>
  );
};

export const AnimeCards: React.FC<AnimeCardsProps> = ({
  anime,
  variant = "compact",
}) => {
  const [selected, setSelected] = useState<AnimeEntry | null>(null);
  const full = variant === "full";

  const renderRating = (entry: AnimeEntry) =>
    entry.score ? (
      <>
        <Image
          src="/star.svg"
          width={11}
          height={11}
          alt="Rating"
          draggable={false}
        />
        {entry.score}/10
      </>
    ) : (
      <span className="ratingUnrated">Not rated</span>
    );

  return (
    <>
      {[...anime]
        .sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
        .map((entry) =>
          full ? (
            <button
              type="button"
              key={entry.id}
              className="animeFullCard interactiveCardButton"
              onClick={() => setSelected(entry)}
            >
              <Image
                className="animeFullCover"
                src={entry.coverImage}
                width={210}
                height={315}
                alt={entry.title}
                draggable={false}
              />
              <div className="animeFullInfo">
                <div className="animeFullTitle">{entry.title}</div>
                <div className="animeFullMeta">
                  {[entry.format, entry.seasonYear].filter(Boolean).join(" · ")}
                </div>
                <div className="animeWatchRow">
                  <StatusBadge entry={entry} />
                  <span className="animeProgressText">
                    {isAnimeMovie(entry)
                      ? "Movie"
                      : getAnimeProgressLabel(entry)}
                  </span>
                </div>
                <ProgressTrack entry={entry} />
                <div className="animeRemaining">
                  {isAnimeMovie(entry)
                    ? null
                    : getAnimeEpisodesRemaining(entry)}
                </div>
                <div className="gameRate animeRate ratingRow">
                  {renderRating(entry)}
                </div>
              </div>
            </button>
          ) : (
            <button
              type="button"
              key={entry.id}
              className="gameCard animeCard interactiveCardButton"
              onClick={() => setSelected(entry)}
            >
              <Image
                className="animeIcon"
                src={entry.coverImage}
                width={66}
                height={92}
                alt={entry.title}
                draggable={false}
              />
              <div className="animeBody">
                <ToolTip content={entry.title} placement="top">
                  <div className="gameTitle animeTitle">
                    {truncate(entry.title)}
                  </div>
                </ToolTip>
                <div className="animeWatchRow">
                  <StatusBadge entry={entry} />
                  <span className="animeProgressText">
                    {isAnimeMovie(entry)
                      ? "Movie"
                      : getAnimeProgressLabel(entry)}
                  </span>
                </div>
                <ProgressTrack entry={entry} />
                <div className="gameRate animeRate ratingRow">
                  {renderRating(entry)}
                </div>
              </div>
            </button>
          )
        )}

      <AnimeViewer
        entry={selected}
        open={selected !== null}
        onClose={() => setSelected(null)}
      />
    </>
  );
};
