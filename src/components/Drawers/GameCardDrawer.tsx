"use client";
import { DrawerHeader, StyledDrawer } from "./DrawerStyles";
import { renderButtons } from "../layout/Projects";
import { Typography } from "@mui/material";
import { GameType } from "../GamesArray";
import SpoilerText from "../SpoilerText";
import { useGameDetails } from "@/hooks/useGameDetails";
import Box from "@mui/material/Box";
import Image from "next/image";

function DrawerWebsiteLink({
  website,
}: {
  website: string | null | undefined;
}) {
  return (
    <Box className="tooltip-section">
      {renderButtons(website ?? null, "Visit Website")}
    </Box>
  );
}

export default function TemporaryDrawer({
  open,
  onClose,
  selectedGame,
}: {
  open: boolean;
  onClose: () => void;
  selectedGame: GameType | null;
}) {
  const gameId = selectedGame?.igdbId ?? null;
  const { details } = useGameDetails(gameId, open && Boolean(selectedGame));
  const genres = details && details.id === gameId ? details.genres : [];

  return (
    <div>
      <StyledDrawer anchor={"bottom"} open={open} onClose={onClose}>
        <DrawerHeader>
          <Box display="flex" alignItems="center" justifyContent="center">
            {selectedGame?.image && (
              <Image
                src={selectedGame.image}
                alt="Project Icon"
                style={{
                  width: 32,
                  height: 32,
                  marginRight: 10,
                  borderRadius: 4,
                }}
                width={32}
                height={32}
                draggable={false}
              />
            )}
            <Typography variant="h5" align="center">
              {selectedGame?.title}
            </Typography>
          </Box>
        </DrawerHeader>
        <Box className="tooltip-drawer-container">
          <Box
            display="flex"
            flexDirection="row"
            gap="12px"
            alignItems="center"
            justifyContent="space-between"
          >
            <Box className="tooltip-section" flex="1">
              <Typography className="tooltip-title">Progress</Typography>
              {selectedGame && (
                <Typography className="tooltip-text">
                  {selectedGame.progress ?? "Not set"}
                </Typography>
              )}
            </Box>
            <DrawerWebsiteLink website={selectedGame?.website} />
          </Box>
          {genres.length > 0 && (
            <Box className="tooltip-section">
              <Typography className="tooltip-title">Genres</Typography>
              <Box className="gameGenreTags">
                {genres.map((genre) => (
                  <span key={genre} className="gameTag">
                    {genre}
                  </span>
                ))}
              </Box>
            </Box>
          )}
          <Box className="tooltip-section">
            <Typography className="tooltip-title">Review</Typography>
            <Typography className="tooltip-text">
              {selectedGame?.reviewText ? (
                <SpoilerText text={selectedGame.reviewText} />
              ) : (
                "There is no review for this game."
              )}
            </Typography>
          </Box>
        </Box>
      </StyledDrawer>
    </div>
  );
}
