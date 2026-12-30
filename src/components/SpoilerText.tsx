"use client";

import { Fragment, useState, type ReactNode } from "react";
import ToolTip from "./ToolTip";

const SPOILER_PATTERN = /\|\|([\s\S]*?)\|\|/g;

function Spoiler({ children }: { children: ReactNode }) {
  const [revealed, setRevealed] = useState(false);

  const toggle = () => setRevealed((value) => !value);

  return (
    <ToolTip
      content={revealed ? "Click to hide spoiler" : "Click to show spoiler"}
      placement="top"
    >
      <span
        role="button"
        tabIndex={0}
        className={`spoiler${revealed ? " revealed" : ""}`}
        aria-expanded={revealed}
        onClick={(event) => {
          event.stopPropagation();
          toggle();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            event.stopPropagation();
            toggle();
          }
        }}
      >
        {children}
      </span>
    </ToolTip>
  );
}

export default function SpoilerText({ text }: { text: string }) {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;

  SPOILER_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = SPOILER_PATTERN.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(
        <Fragment key={key++}>{text.slice(lastIndex, match.index)}</Fragment>
      );
    }
    nodes.push(<Spoiler key={key++}>{match[1]}</Spoiler>);
    lastIndex = SPOILER_PATTERN.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(<Fragment key={key++}>{text.slice(lastIndex)}</Fragment>);
  }

  return <>{nodes}</>;
}
