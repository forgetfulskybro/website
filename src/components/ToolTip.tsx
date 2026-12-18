"use client";
import { Tooltip, Zoom } from "@mui/material";
import React, { useEffect, useRef, useState } from "react";

export default function ToolTip({
  children,
  content,
  placement,
  tapToOpen = false,
}: {
  children: React.ReactElement<any, any>;
  content: string;
  placement:
    | "bottom-end"
    | "bottom-start"
    | "bottom"
    | "left-end"
    | "left-start"
    | "left"
    | "right-end"
    | "right-start"
    | "right"
    | "top-end"
    | "top-start"
    | "top"
    | undefined;
  tapToOpen?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!tapToOpen || !open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [tapToOpen, open]);

  const handleClick = () => {
    if (!tapToOpen) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(hover: none), (pointer: coarse)").matches
    ) {
      setOpen((value) => !value);
    }
  };

  return (
    <>
      <Tooltip
        slotProps={{
          popper: {
            modifiers: [
              {
                name: "offset",
                options: {
                  offset: [0, -10],
                },
              },
            ],
          },
        }}
        TransitionComponent={Zoom}
        title={content}
        placement={placement}
        disableInteractive
        disableTouchListener={tapToOpen}
        open={tapToOpen ? open : undefined}
        onOpen={() => {
          if (tapToOpen) setOpen(true);
        }}
        onClose={() => {
          if (tapToOpen) setOpen(false);
        }}
      >
        {tapToOpen ? (
          <span
            ref={wrapperRef}
            style={{ display: "inline" }}
            onClick={handleClick}
          >
            {children}
          </span>
        ) : (
          children
        )}
      </Tooltip>
    </>
  );
}
