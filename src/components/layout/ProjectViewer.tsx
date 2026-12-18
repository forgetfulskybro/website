"use client";

import { ProjectData } from "@/components/ProjectsArray";
import { Dialog } from "@mui/material";
import { m } from "framer-motion";
import Image from "next/image";
import React from "react";

interface ProjectViewerProps {
  project: ProjectData | null;
  open: boolean;
  onClose: () => void;
}

const darkenColor = (color: string): string => {
  const hex = color.replace("#", "");
  const r = Math.floor(parseInt(hex.substring(0, 2), 16) * 0.7);
  const g = Math.floor(parseInt(hex.substring(2, 4), 16) * 0.7);
  const b = Math.floor(parseInt(hex.substring(4, 6), 16) * 0.7);
  return `#${r.toString(16).padStart(2, "0")}${g
    .toString(16)
    .padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
};

export default function ProjectViewer({
  project,
  open,
  onClose,
}: ProjectViewerProps) {
  if (!project) return null;

  const end = project.footer.end ?? "Present";
  const communityLabel = project.community?.includes("fluxer.gg")
    ? "Fluxer"
    : project.community?.includes("strafe.chat")
      ? "Strafe"
      : "Discord";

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
        key={project.target}
        className="projectViewer"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 }}
      >
        <m.div
          className="projectViewerHeader"
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.3 }}
        >
          {project.image && (
            <Image
              className="projectViewerIcon"
              src={project.image}
              width={56}
              height={56}
              alt={`${project.title} icon`}
              draggable={false}
            />
          )}
          <div className="projectViewerHeading">
            <h2 className="projectViewerTitle">{project.title}</h2>
            <div className="projectViewerSubhead">
              {project.flags.map((flag) => (
                <span
                  key={flag.name}
                  className="projectViewerFlag"
                  style={{
                    color: flag.color,
                    backgroundColor: `${flag.color}22`,
                  }}
                >
                  {flag.name}
                </span>
              ))}
              <span className="projectViewerTimeline">
                {project.footer.start} – {end}
              </span>
            </div>
          </div>
        </m.div>

        <div className="projectViewerScroll">
          <m.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18, duration: 0.3 }}
          >
            <div className="projectViewerLabel">About</div>
            <p className="projectViewerDesc">{project.description}</p>
          </m.div>

          <m.div
            className="projectViewerStats"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.24, duration: 0.3 }}
          >
            <div className="projectViewerStat">
              <span className="projectViewerStatLabel">Started</span>
              <span className="projectViewerStatValue">
                {project.footer.start}
              </span>
            </div>
            <div className="projectViewerStat">
              <span className="projectViewerStatLabel">Ended</span>
              <span className="projectViewerStatValue">{end}</span>
            </div>
          </m.div>

          {project.tags.length > 0 && (
            <m.div
              className="projectViewerTags"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.3 }}
            >
              <span className="projectViewerLabel">Tags</span>
              {project.tags.map((tag) => (
                <span
                  key={tag.name}
                  className="projectViewerTag"
                  style={{ backgroundColor: darkenColor(tag.color) }}
                >
                  {tag.name}
                </span>
              ))}
            </m.div>
          )}
        </div>

        <m.div
          className="projectViewerFooter"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.36, duration: 0.3 }}
        >
          {project.github && (
            <a
              className="projectViewerButton"
              href={project.github}
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
          )}
          {project.community && (
            <a
              className="projectViewerButton"
              href={project.community}
              target="_blank"
              rel="noopener noreferrer"
            >
              {communityLabel}
            </a>
          )}
          {project.website && (
            <a
              className="projectViewerButton"
              href={project.website}
              target="_blank"
              rel="noopener noreferrer"
            >
              Website
            </a>
          )}
          <button
            type="button"
            className="projectViewerButton"
            onClick={onClose}
          >
            Close
          </button>
        </m.div>
      </m.div>
    </Dialog>
  );
}
