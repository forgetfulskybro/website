"use client";
import { WakaStatItem } from "../../app/api/wakatime/wakatimeData";
import { WakaTime } from "@/hooks/WakaTime";
import {
  m,
  useMotionValue,
  useAnimationFrame,
  useMotionValueEvent,
} from "framer-motion";
import { Dialog } from "@mui/material";
import Image from "next/image";
import React from "react";

const formatDuration = (seconds: number) => {
  const totalMinutes = Math.max(0, Math.round(seconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours <= 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
};

const formatDay = (value: string) => {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const WakaList = ({
  title,
  items,
  delay = 0,
}: {
  title: string;
  items: WakaStatItem[];
  delay?: number;
}) => {
  if (items.length === 0) return null;

  return (
    <m.div
      className="wakaViewerSection"
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay, duration: 0.25, ease: "easeOut" }}
    >
      <h3 className="wakaViewerSectionTitle">{title}</h3>
      <div className="wakaViewerList">
        {items.map((item, index) => (
          <div className="wakaViewerListItem" key={item.name}>
            <div className="wakaViewerListHead">
              <span className="wakaViewerListName">{item.name}</span>
              <span className="wakaViewerListValue">
                {item.text || formatDuration(item.seconds)}
              </span>
            </div>
            <div className="wakaViewerBar" aria-hidden="true">
              <m.span
                className="wakaViewerBarFill"
                initial={{ scaleX: 0 }}
                animate={{
                  scaleX: Math.min(1, Math.max(0, item.percent / 100)),
                }}
                transition={{
                  delay: delay + 0.08 + index * 0.04,
                  duration: 0.35,
                  ease: "easeOut",
                }}
                style={{ transformOrigin: "left", width: "100%" }}
              />
            </div>
          </div>
        ))}
      </div>
    </m.div>
  );
};

export const Waka: React.FC = () => {
  const data = WakaTime();
  const decimal = data.decimal ?? 0;
  const hoursMotion = useMotionValue(0);
  const [displayHours, setDisplayHours] = React.useState(0);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    hoursMotion.set(0);
  }, [decimal, hoursMotion]);

  useAnimationFrame(() => {
    const current = hoursMotion.get();
    if (current < decimal) {
      const increment = Math.max(1, Math.ceil((decimal - current) / 20));
      hoursMotion.set(Math.min(current + increment, decimal));
    }
  });

  useMotionValueEvent(hoursMotion, "change", (latest) => {
    setDisplayHours(Math.round(latest));
  });

  const stats = [
    {
      label: "Total coding time",
      value: `${Math.round(decimal).toLocaleString("en-US")} hrs`,
    },
    { label: "Today", value: formatDuration(data.todaySeconds ?? 0) },
    {
      label: "Last 7 days",
      value: formatDuration(data.weekSeconds ?? 0),
    },
    {
      label: "Daily average (7 days)",
      value: formatDuration(data.dailyAverageSeconds ?? 0),
    },
  ];

  const bestDay = data.bestDay;
  const categories = data.categories ?? [];
  const editors = data.editors ?? [];
  const operatingSystems = data.operatingSystems ?? [];

  return (
    <>
      <button
        type="button"
        className="homeStatusCard homeWakaCard"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
      >
        <Image
          className="homeStatusCover homeStatusLogo"
          src="/wakatime.png"
          alt="WakaTime Logo"
          width={64}
          height={64}
        />
        <div className="homeStatusBody">
          <span className="homeStatusTitle">
            {displayHours.toLocaleString()}+ hours
          </span>
          <span className="homeStatusArtist">on WakaTime</span>
        </div>
      </button>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="sm"
        fullWidth
        sx={{
          "& .MuiDialog-paper": {
            backgroundColor: "rgba(23, 23, 23, 0.82)",
            backdropFilter: "blur(14px)",
            borderRadius: "16px",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            boxShadow: "none",
            overflow: "hidden",
            color: "#fff",
            backgroundImage: "none",
          },
        }}
      >
        <m.div
          className="wakaViewer"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        >
          <m.div
            className="wakaViewerHeader"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06, duration: 0.28, ease: "easeOut" }}
          >
            <div className="wakaViewerHeading">
              <h2 className="wakaViewerTitle">
                <m.span
                  initial={{ opacity: 0, scale: 0.86 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1, duration: 0.3, ease: "easeOut" }}
                  style={{ display: "inline-flex" }}
                >
                  <Image
                    src="/wakatime.png"
                    alt=""
                    width={26}
                    height={26}
                    draggable={false}
                  />
                </m.span>
                WakaTime
              </h2>
              <div className="wakaViewerSubtitle">
                My coding activity and top tools
              </div>
            </div>
            <m.div
              className="wakaViewerTotal"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12, duration: 0.28, ease: "easeOut" }}
            >
              <span className="wakaViewerTotalValue">
                {Math.round(decimal).toLocaleString("en-US")}
              </span>
              <span className="wakaViewerTotalLabel">Total hours</span>
            </m.div>
          </m.div>

          <div className="wakaViewerScroll">
            <div className="wakaViewerStats">
              {stats.map((stat, index) => (
                <m.div
                  className="wakaViewerStat"
                  key={stat.label}
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{
                    delay: 0.12 + index * 0.04,
                    duration: 0.25,
                    ease: "easeOut",
                  }}
                >
                  <span className="wakaViewerStatLabel">{stat.label}</span>
                  <span className="wakaViewerStatValue">{stat.value}</span>
                </m.div>
              ))}
              <m.div
                className="wakaViewerStat wakaViewerStatWide"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.28, duration: 0.25, ease: "easeOut" }}
              >
                <span className="wakaViewerStatLabel">Best day (7 days)</span>
                <span className="wakaViewerStatValue">
                  {bestDay
                    ? `${formatDay(bestDay.date)} · ${formatDuration(
                        bestDay.seconds
                      )}`
                    : "—"}
                </span>
              </m.div>
            </div>

            <WakaList
              title="Top languages (7 days)"
              items={data.languages ?? []}
              delay={0.24}
            />
            <WakaList
              title="Top projects (7 days)"
              items={data.projects ?? []}
              delay={0.32}
            />

            {(categories.length > 0 ||
              editors.length > 0 ||
              operatingSystems.length > 0) && (
              <m.div
                className="wakaViewerSection"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4, duration: 0.25, ease: "easeOut" }}
              >
                <h3 className="wakaViewerSectionTitle">Tools & categories</h3>
                <div className="wakaViewerChips">
                  {categories[0] && (
                    <span className="wakaViewerChip">
                      {categories[0].name} ·{" "}
                      {categories[0].text ||
                        formatDuration(categories[0].seconds)}
                    </span>
                  )}
                  {editors.map((item) => (
                    <span className="wakaViewerChip" key={`editor-${item.name}`}>
                      {item.name}
                    </span>
                  ))}
                  {operatingSystems.map((item) => (
                    <span key={`os-${item.name}`} className="wakaViewerChip">
                      {item.name}
                    </span>
                  ))}
                </div>
              </m.div>
            )}
          </div>

          <m.div
            className="wakaViewerFooter"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.36, duration: 0.28, ease: "easeOut" }}
          >
            <a
              className="wakaViewerButton"
              href="https://wakatime.com/@ForGetFulSkyBro"
              target="_blank"
              rel="noopener noreferrer"
            >
              View profile
            </a>
            <button
              type="button"
              className="wakaViewerButton"
              onClick={() => setOpen(false)}
            >
              Close
            </button>
          </m.div>
        </m.div>
      </Dialog>
    </>
  );
};
