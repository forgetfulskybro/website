"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import MusicHistory from "@/components/MusicHistory/MusicHistory";
import type { Response } from "@/app/api/lastfm/LastFMData";

export default function Lyrics({
  children,
  lastFMSongData,
}: {
  children: ReactNode;
  lastFMSongData: Partial<Response>;
}) {
  const [open, setOpen] = useState(false);

  const openHistory = () => setOpen(true);

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={openHistory}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            if (event.key === " ") event.preventDefault();
            openHistory();
          }
        }}
      >
        {children}
      </div>
      {open && (
        <MusicHistory
          lastFMSongData={lastFMSongData}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
