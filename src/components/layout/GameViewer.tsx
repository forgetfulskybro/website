"use client";

import {
  Box,
  Button,
  Dialog,
  DialogContent,
  IconButton,
  Skeleton,
  Typography,
} from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import { AnimatePresence, m } from "framer-motion";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useGameDetails } from "@/hooks/useGameDetails";
import type { IgdbGame } from "@/lib/igdb";
import { ThemeColors } from "../Lyrics/theme";
import { GameType } from "../GamesArray";
import SpoilerText from "../SpoilerText";

interface GameViewerProps {
  open: boolean;
  onClose: () => void;
  game: GameType | null;
  themeColors: ThemeColors;
}

const IGDB_IMAGE_BASE = "https://images.igdb.com/igdb/image/upload";

const DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const NUMBER_FORMATTER = new Intl.NumberFormat("en-US");

function screenshotUrl(imageId: string, size: "t_screenshot_med" | "t_1080p") {
  return `${IGDB_IMAGE_BASE}/${size}/${imageId}.jpg`;
}

function formatReleaseDate(date: string | null): string | null {
  if (!date) return null;

  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;

  return DATE_FORMATTER.format(parsed);
}

function formatCount(count: number): string {
  return NUMBER_FORMATTER.format(count);
}

function buildFacts(details: IgdbGame): { label: string; value: string }[] {
  const facts: { label: string; value: string }[] = [];

  const add = (label: string, values: string[] | null) => {
    const value = (values ?? []).join(", ");
    if (value) facts.push({ label, value });
  };

  add("Developers", details.developers);
  add("Publishers", details.publishers);
  add("Platforms", details.platforms);
  add("Themes", details.themes);
  add("Game modes", details.gameModes);
  add("Perspectives", details.playerPerspectives);
  add("Franchises", details.franchises);

  return facts;
}

function StatCard({
  label,
  value,
  suffix,
  hint,
}: {
  label: string;
  value: string;
  suffix?: string;
  hint?: string;
}) {
  return (
    <Box
      sx={{
        minWidth: 0,
        px: 1.5,
        py: 1.25,
        borderRadius: "10px",
        border: "1px solid rgba(255, 255, 255, 0.06)",
        backgroundColor: "rgba(255, 255, 255, 0.035)",
      }}
    >
      <Typography
        sx={{
          mb: "4px",
          fontSize: "0.65rem",
          letterSpacing: "1px",
          textTransform: "uppercase",
          color: "rgba(255, 255, 255, 0.45)",
        }}
      >
        {label}
      </Typography>
      <Typography
        component="div"
        sx={{
          fontSize: "1.05rem",
          fontWeight: 600,
          lineHeight: 1.25,
          color: "rgba(255, 255, 255, 0.92)",
        }}
      >
        {value}
        {suffix && (
          <Box
            component="span"
            sx={{
              ml: "3px",
              fontSize: "0.7rem",
              fontWeight: 400,
              color: "rgba(255, 255, 255, 0.45)",
            }}
          >
            {suffix}
          </Box>
        )}
      </Typography>
      {hint && (
        <Typography
          sx={{
            mt: "3px",
            fontSize: "0.7rem",
            color: "rgba(255, 255, 255, 0.45)",
          }}
        >
          {hint}
        </Typography>
      )}
    </Box>
  );
}

function ExternalIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M10 6V8H5V19H16V14H18V20C18 20.55 17.55 21 17 21H4C3.45 21 3 20.55 3 20V7C3 6.45 3.45 6 4 6H10ZM21 3V11H19V6.41L11.21 14.21L9.79 12.79L17.59 5H13V3H21Z"
        fill="currentColor"
      />
    </svg>
  );
}

const lightboxNavSx = (side: "left" | "right"): SxProps<Theme> => ({
  position: "absolute",
  top: "50%",
  [side]: 22,
  transform: "translateY(-50%)",
  zIndex: 2,
  color: "#fff",
  backgroundColor: "rgba(0, 0, 0, 0.45)",
  "&:hover": {
    backgroundColor: "rgba(0, 0, 0, 0.7)",
  },
});

export const GameViewer: React.FC<GameViewerProps> = ({
  open,
  onClose,
  game,
  themeColors,
}) => {
  const gameId = game?.igdbId ?? null;
  const { details, loading, error, retry } = useGameDetails(
    gameId,
    open && Boolean(game)
  );
  const [activeScreenshot, setActiveScreenshot] = useState<number | null>(null);

  const igdb = details && gameId !== null && details.id === gameId ? details : null;
  const screenshots = useMemo(() => igdb?.screenshotIds ?? [], [igdb]);
  const screenshotCount = screenshots.length;

  useEffect(() => {
    if (!open) setActiveScreenshot(null);
  }, [open]);

  useEffect(() => {
    if (activeScreenshot === null || screenshotCount === 0) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setActiveScreenshot(null);
      } else if (event.key === "ArrowRight") {
        setActiveScreenshot((current) =>
          current === null ? current : (current + 1) % screenshotCount
        );
      } else if (event.key === "ArrowLeft") {
        setActiveScreenshot((current) =>
          current === null
            ? current
            : (current - 1 + screenshotCount) % screenshotCount
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [activeScreenshot, screenshotCount]);

  if (!game) return null;

  const facts = igdb ? buildFacts(igdb) : [];
  const releaseLabel = igdb ? formatReleaseDate(igdb.releaseDate) : null;
  const genreTags = igdb?.genres ?? [];

  const activeImageId =
    activeScreenshot !== null ? screenshots[activeScreenshot] : undefined;

  const showScreenshot = (index: number) => {
    if (screenshots.length === 0) return;

    setActiveScreenshot(
      ((index % screenshots.length) + screenshots.length) % screenshots.length
    );
  };

  const handleClose = () => {
    setActiveScreenshot(null);
    onClose();
  };

  const labelSx: SxProps<Theme> = {
    color: themeColors.lighter,
    opacity: 0.8,
    textTransform: "uppercase",
    fontSize: "0.7rem",
    letterSpacing: "1px",
    marginBottom: "8px",
  };

  const bodyTextSx: SxProps<Theme> = {
    color: "rgba(255, 255, 255, 0.9)",
    lineHeight: 1.7,
    fontSize: "0.95rem",
  };

  const footerButtonSx: SxProps<Theme> = {
    color: themeColors.light,
    borderColor: "rgba(255, 255, 255, 0.2)",
    "&:hover": {
      borderColor: themeColors.lighter,
      backgroundColor: "rgba(255, 255, 255, 0.1)",
    },
    textTransform: "none",
    padding: "6px 16px",
    borderRadius: "6px",
    fontSize: "0.85rem",
    textDecoration: "none",
    display: "inline-flex",
    alignItems: "center",
    gap: "6px",
  };

  return (
    <Dialog
      sx={{
        "& .MuiDialog-paper": {
          position: "relative",
          overflow: "hidden",
          color: "#fff",
          backgroundColor: "rgba(23, 23, 23, 0.82)",
          backdropFilter: "blur(14px)",
          borderRadius: "16px",
          border: "1px solid rgba(255, 255, 255, 0.1)",
          boxShadow: "none",
          backgroundImage: "none",
        },
      }}
      fullWidth
      maxWidth="md"
      open={open}
      onClose={(_, reason) => {
        if (activeScreenshot !== null) {
          setActiveScreenshot(null);
          return;
        }

        if (reason === "backdropClick" || reason === "escapeKeyDown") {
          handleClose();
        }
      }}
    >
      <Box sx={{ position: "relative" }}>
        <m.div
          key={game.target}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
              padding: "24px 24px 0",
            }}
          >
            {game.image && (
              <m.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1, duration: 0.3 }}
                style={{ flexShrink: 0 }}
              >
                <Image
                  src={game.image}
                  alt={game.title}
                  width={48}
                  height={48}
                  draggable={false}
                  style={{
                    borderRadius: "8px",
                    objectFit: "cover",
                  }}
                />
              </m.div>
            )}
            <m.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.3 }}
              style={{ minWidth: 0 }}
            >
              <Typography
                variant="h5"
                component="div"
                sx={{
                  color: themeColors.lighter,
                  fontWeight: 600,
                  marginBottom: "4px",
                  lineHeight: 1.25,
                }}
              >
                {game.title}
              </Typography>
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "10px",
                }}
              >
                {game.myRating && (
                  <div
                    className="ratingRow"
                    style={{
                      display: "inline-grid",
                      gridTemplateColumns: "14px auto",
                      alignItems: "center",
                      columnGap: 4,
                      flexShrink: 0,
                      height: 18,
                      lineHeight: "18px",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <svg
                      width={14}
                      height={14}
                      viewBox="0 0 576 512"
                      aria-hidden="true"
                      focusable="false"
                      style={{
                        display: "block",
                        width: 14,
                        height: 14,
                        justifySelf: "center",
                        alignSelf: "center",
                        transform: "translateY(-1px)",
                      }}
                    >
                      <path
                        fill="#F9E13F"
                        d="M316.9 18C311.6 7 300.4 0 288.1 0s-23.4 7-28.8 18L195 150.3 51.4 171.5c-12 1.8-22 10.2-25.7 21.7s-.7 24.2 7.9 32.7L137.8 329 113.2 474.7c-2 12 3 24.2 12.9 31.3s23 8 33.8 2.3l128.3-68.5 128.3 68.5c10.8 5.7 23.9 4.9 33.8-2.3s14.9-19.3 12.9-31.3L438.5 329 542.7 225.9c8.6-8.5 11.7-21.2 7.9-32.7s-13.7-19.9-25.7-21.7L381.2 150.3 316.9 18z"
                      />
                    </svg>
                    <span
                      style={{
                        display: "block",
                        color: themeColors.light,
                        fontSize: "0.9rem",
                        lineHeight: "18px",
                        opacity: 0.8,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {game.myRating}/10
                    </span>
                  </div>
                )}
                {igdb?.gameType && (
                  <Typography
                    component="span"
                    sx={{
                      fontSize: "0.78rem",
                      color: "rgba(255, 255, 255, 0.45)",
                    }}
                  >
                    {igdb.gameType}
                  </Typography>
                )}
              </Box>
            </m.div>
          </Box>

          <DialogContent
            sx={{
              padding: "16px 24px 24px",
              "&.MuiDialogContent-root": {
                paddingTop: "16px",
              },
            }}
          >
            <m.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.3 }}
              style={{
                maxHeight: "56vh",
                overflowY: "auto",
                overflowX: "hidden",
                paddingRight: "8px",
              }}
            >
              <AnimatePresence mode="wait" initial={false}>
                {loading && (
                  <m.div
                    key="game-loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        gap: "8px",
                        marginBottom: "16px",
                        overflow: "hidden",
                      }}
                    >
                      {[0, 1, 2].map((item) => (
                        <Skeleton
                          key={item}
                          animation="pulse"
                          variant="rounded"
                          sx={{
                            flex: "0 0 auto",
                            width: { xs: 132, sm: 168 },
                            height: { xs: 74, sm: 94 },
                            borderRadius: "9px",
                            backgroundColor: "rgba(255, 255, 255, 0.06)",
                          }}
                        />
                      ))}
                    </Box>
                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fit, minmax(140px, 1fr))",
                        gap: "10px",
                        marginBottom: "20px",
                      }}
                    >
                      {[0, 1, 2].map((item) => (
                        <Skeleton
                          key={item}
                          animation="pulse"
                          variant="rounded"
                          height={64}
                          sx={{
                            borderRadius: "10px",
                            backgroundColor: "rgba(255, 255, 255, 0.05)",
                          }}
                        />
                      ))}
                    </Box>
                    <Skeleton
                      animation="pulse"
                      variant="text"
                      width="22%"
                      height={14}
                      sx={{
                        backgroundColor: "rgba(255, 255, 255, 0.06)",
                        marginBottom: "10px",
                      }}
                    />
                    <Skeleton
                      animation="pulse"
                      variant="text"
                      width="100%"
                      height={16}
                      sx={{ backgroundColor: "rgba(255, 255, 255, 0.05)" }}
                    />
                    <Skeleton
                      animation="pulse"
                      variant="text"
                      width="94%"
                      height={16}
                      sx={{ backgroundColor: "rgba(255, 255, 255, 0.05)" }}
                    />
                    <Skeleton
                      animation="pulse"
                      variant="text"
                      width="76%"
                      height={16}
                      sx={{ backgroundColor: "rgba(255, 255, 255, 0.05)" }}
                    />
                  </m.div>
                )}

                {!loading && error && (
                  <m.div
                    key="game-error"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: "10px",
                        padding: "12px 16px",
                        borderRadius: "10px",
                        border: "1px solid rgba(255, 255, 255, 0.08)",
                        backgroundColor: "rgba(255, 255, 255, 0.03)",
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: "0.85rem",
                          color: "rgba(255, 255, 255, 0.65)",
                        }}
                      >
                        More details could not be loaded right now.
                      </Typography>
                      <Button
                        onClick={retry}
                        variant="outlined"
                        size="small"
                        sx={{
                          ...footerButtonSx,
                          padding: "3px 12px",
                          fontSize: "0.78rem",
                        }}
                      >
                        Try again
                      </Button>
                    </Box>
                  </m.div>
                )}

                {!loading && !error && igdb && (
                  <m.div
                    key={`game-${igdb.id}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.25 }}
                  >
                    {screenshots.length > 0 && (
                      <Box
                        sx={{
                          display: "flex",
                          gap: "8px",
                          overflowX: "auto",
                          overflowY: "hidden",
                          paddingBottom: "8px",
                          marginBottom: "16px",
                        }}
                      >
                        {screenshots.map((imageId, index) => (
                          <Box
                            component="button"
                            type="button"
                            key={imageId}
                            onClick={() => setActiveScreenshot(index)}
                            aria-label={`View screenshot ${index + 1} of ${screenshots.length}`}
                            sx={{
                              position: "relative",
                              flex: "0 0 auto",
                              width: { xs: 132, sm: 168 },
                              aspectRatio: "16 / 9",
                              padding: 0,
                              border: "1px solid rgba(255, 255, 255, 0.08)",
                              borderRadius: "9px",
                              overflow: "hidden",
                              backgroundColor: "rgba(255, 255, 255, 0.04)",
                              cursor: "pointer",
                              transition: "border-color 0.2s ease",
                              "& img": {
                                opacity: 0.88,
                                transition:
                                  "transform 0.35s ease, opacity 0.25s ease",
                              },
                              "&:hover": {
                                borderColor: "rgba(255, 255, 255, 0.25)",
                              },
                              "&:hover img": {
                                opacity: 1,
                                transform: "scale(1.06)",
                              },
                              "&:focus-visible": {
                                outline: "1px solid rgba(255, 255, 255, 0.5)",
                                outlineOffset: "2px",
                              },
                            }}
                          >
                            <Image
                              src={screenshotUrl(imageId, "t_screenshot_med")}
                              alt={`${game.title} screenshot ${index + 1}`}
                              fill
                              sizes="180px"
                              draggable={false}
                              style={{ objectFit: "cover" }}
                            />
                          </Box>
                        ))}
                      </Box>
                    )}

                    <Box
                      sx={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fit, minmax(140px, 1fr))",
                        gap: "10px",
                        marginBottom: "20px",
                      }}
                    >
                      {igdb.rating !== null && (
                        <StatCard
                          label="IGDB Rating"
                          value={`${igdb.rating}`}
                          suffix="/100"
                          hint={
                            igdb.ratingCount
                              ? `${formatCount(igdb.ratingCount)} ratings`
                              : undefined
                          }
                        />
                      )}
                      {igdb.aggregatedRating !== null && (
                        <StatCard
                          label="Critic Score"
                          value={`${igdb.aggregatedRating}`}
                          suffix="/100"
                          hint={
                            igdb.aggregatedRatingCount
                              ? `${formatCount(igdb.aggregatedRatingCount)} critic reviews`
                              : undefined
                          }
                        />
                      )}
                      {releaseLabel && (
                        <StatCard label="Released" value={releaseLabel} />
                      )}
                    </Box>

                    {(igdb.summary || igdb.storyline) && (
                      <Box mb={3}>
                        <Typography variant="subtitle2" sx={labelSx}>
                          About
                        </Typography>
                        <Typography sx={bodyTextSx}>
                          {igdb.summary || igdb.storyline}
                        </Typography>
                      </Box>
                    )}

                    {facts.length > 0 && (
                      <Box>
                        <Typography variant="subtitle2" sx={labelSx}>
                          Details
                        </Typography>
                        <Box
                          sx={{
                            display: "grid",
                            gridTemplateColumns: {
                              xs: "1fr",
                              sm: "1fr 1fr",
                            },
                            columnGap: "24px",
                            rowGap: "14px",
                          }}
                        >
                          {facts.map((fact) => (
                            <Box key={fact.label} sx={{ minWidth: 0 }}>
                              <Typography
                                sx={{
                                  mb: "3px",
                                  fontSize: "0.65rem",
                                  letterSpacing: "0.8px",
                                  textTransform: "uppercase",
                                  color: "rgba(255, 255, 255, 0.42)",
                                }}
                              >
                                {fact.label}
                              </Typography>
                              <Typography
                                sx={{
                                  fontSize: "0.88rem",
                                  lineHeight: 1.55,
                                  color: "rgba(255, 255, 255, 0.88)",
                                }}
                              >
                                {fact.value}
                              </Typography>
                            </Box>
                          ))}
                        </Box>
                      </Box>
                    )}
                  </m.div>
                )}
              </AnimatePresence>

              <Box
                sx={{
                  height: "1px",
                  margin: "4px 0 20px",
                  backgroundColor: "rgba(255, 255, 255, 0.08)",
                }}
              />

              {genreTags.length > 0 && (
                <Box mb={3}>
                  <Typography variant="subtitle2" sx={labelSx}>
                    Genres
                  </Typography>
                  <Box className="gameGenreTags">
                    {genreTags.map((tag) => (
                      <span key={tag} className="gameTag">
                        {tag}
                      </span>
                    ))}
                  </Box>
                </Box>
              )}

              {game.reviewText && (
                <Box mb={3}>
                  <Typography variant="subtitle2" sx={labelSx}>
                    Review
                  </Typography>
                  <Typography sx={{ ...bodyTextSx, whiteSpace: "pre-line" }}>
                    <SpoilerText text={game.reviewText} />
                  </Typography>
                </Box>
              )}

              {game.progress && (
                <Box>
                  <Typography variant="subtitle2" sx={labelSx}>
                    Progress
                  </Typography>
                  <Typography sx={bodyTextSx}>{game.progress}</Typography>
                </Box>
              )}
            </m.div>

            <m.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.3 }}
              style={{
                display: "flex",
                justifyContent: "flex-end",
                flexWrap: "wrap",
                gap: "8px",
                marginTop: "16px",
                paddingTop: "16px",
                borderTop: "1px solid rgba(255, 255, 255, 0.1)",
              }}
            >
              {igdb?.igdbUrl && (
                <Button
                  component="a"
                  href={igdb.igdbUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={footerButtonSx}
                  variant="outlined"
                >
                  <ExternalIcon />
                  View on IGDB
                </Button>
              )}
              {game.website && (
                <Button
                  component="a"
                  href={game.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  sx={footerButtonSx}
                  variant="outlined"
                >
                  <ExternalIcon />
                  Visit Website
                </Button>
              )}
              <Button onClick={handleClose} sx={footerButtonSx} variant="outlined">
                Close
              </Button>
            </m.div>
          </DialogContent>
        </m.div>

        <AnimatePresence>
          {activeImageId && (
            <m.div
              key="screenshot-lightbox"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              style={{
                position: "absolute",
                inset: 0,
                zIndex: 10,
                display: "flex",
                flexDirection: "column",
                backgroundColor: "#0c0c0e",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "12px 16px 8px",
                }}
              >
                <Typography
                  sx={{
                    fontSize: "0.72rem",
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                    color: "rgba(255, 255, 255, 0.5)",
                  }}
                >
                  Screenshot {(activeScreenshot ?? 0) + 1} / {screenshots.length}
                </Typography>
                <IconButton
                  aria-label="Close screenshot"
                  size="small"
                  onClick={() => setActiveScreenshot(null)}
                  sx={{
                    color: "rgba(255, 255, 255, 0.8)",
                    border: "1px solid rgba(255, 255, 255, 0.12)",
                    "&:hover": { backgroundColor: "rgba(255, 255, 255, 0.08)" },
                  }}
                >
                  <CloseRoundedIcon fontSize="small" />
                </IconButton>
              </Box>
              <Box
                sx={{
                  position: "relative",
                  flex: 1,
                  minHeight: 0,
                  padding: "0 16px 16px",
                }}
              >
                <Image
                  src={screenshotUrl(activeImageId, "t_1080p")}
                  alt={`${game.title} screenshot ${(activeScreenshot ?? 0) + 1}`}
                  fill
                  sizes="(max-width: 900px) 92vw, 820px"
                  draggable={false}
                  style={{ objectFit: "contain" }}
                />
                {screenshots.length > 1 && (
                  <>
                    <IconButton
                      aria-label="Previous screenshot"
                      onClick={() =>
                        showScreenshot((activeScreenshot ?? 0) - 1)
                      }
                      sx={lightboxNavSx("left")}
                    >
                      <ChevronLeftRoundedIcon />
                    </IconButton>
                    <IconButton
                      aria-label="Next screenshot"
                      onClick={() =>
                        showScreenshot((activeScreenshot ?? 0) + 1)
                      }
                      sx={lightboxNavSx("right")}
                    >
                      <ChevronRightRoundedIcon />
                    </IconButton>
                  </>
                )}
              </Box>
            </m.div>
          )}
        </AnimatePresence>
      </Box>
    </Dialog>
  );
};
