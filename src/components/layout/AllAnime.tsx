"use client";
import { AnimeEntry } from "@/lib/anilist";
import { AnimeCards } from "./AnimeCards";
import React from "react";

interface AnimeProps {
  anime: AnimeEntry[];
}

const UNFINISHED_STATUSES = new Set([
  "CURRENT",
  "REPEATING",
  "PAUSED",
  "DROPPED",
]);

export const AllAnime: React.FC<AnimeProps> = ({ anime }) => {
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

  return (
    <>
      <div className="animeSummary">
        {summary.map((item) => (
          <div className="animeSummaryStat" key={item.label}>
            <span className="animeSummaryValue">{item.value}</span>
            <span className="animeSummaryLabel">{item.label}</span>
          </div>
        ))}
      </div>
      <AnimeCards anime={anime} variant="full" />
    </>
  );
};
