import fs from "node:fs";
import path from "node:path";
import type { ReactNode } from "react";
import {
  DiscordEmbedTitle,
  DiscordEmbedSubtitle,
  DiscordEmbedContent,
  DiscordEmbedImage,
  DiscordEmbedGallery,
  DiscordEmbedButton,
  DiscordEmbedButtons,
  serializeDiscordEmbed,
} from "@/lib/embeds/build";
import { DEFAULT_ACCENT_COLOR, SITE_URL } from "@/lib/constants";

export { SITE_URL };

const SAFE_SEGMENT = /^[a-z0-9-]+$/i;
const STILL_MEDIA = /\.(png|jpe?g|gif|webp|avif)(\?.*)?$/i;

export function toAbsoluteUrl(src: string): string {
  if (/^https?:\/\//i.test(src)) return src;
  return `${SITE_URL}${src.startsWith("/") ? "" : "/"}${encodeURI(src)}`;
}

export function isDiscordMedia(src: string | null | undefined): src is string {
  return typeof src === "string" && STILL_MEDIA.test(src);
}

function writeEmbedFile(embedPath: string, payload: unknown): void {
  const segments = embedPath.split("/").filter(Boolean);
  if (segments.length === 0) return;
  if (!segments.every((segment) => SAFE_SEGMENT.test(segment))) return;

  try {
    const dir = path.join(process.cwd(), "public", "embeds");
    const filePath = path.join(dir, ...segments) + ".json";
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(payload));
  } catch {
    // Best effort: Discord falls back to the Open Graph tags if this fails.
  }
}

export function DiscordEmbedLink({ href }: { href: string }) {
  return (
    <link
      rel="discord:component-embed"
      type="application/json"
      href={href}
    />
  );
}

type DiscordEmbedRootProps = {
  path: string;
  url?: string;
  accentColor?: string | number;
  fallbackImageUrl?: string;
  children?: ReactNode;
};

function DiscordEmbedRoot({
  path: embedPath,
  url,
  accentColor = DEFAULT_ACCENT_COLOR,
  fallbackImageUrl = `${SITE_URL}/api/og`,
  children,
}: DiscordEmbedRootProps) {
  const payload = serializeDiscordEmbed({
    accentColor,
    url: url ?? `${SITE_URL}/${embedPath}`,
    fallbackImageUrl,
    children,
  });
  writeEmbedFile(embedPath, payload);

  return (
    <>
      {children}
      <DiscordEmbedLink href={`${SITE_URL}/embeds/${embedPath}.json`} />
    </>
  );
}

export const DiscordEmbed = Object.assign(DiscordEmbedRoot, {
  title: DiscordEmbedTitle,
  subtitle: DiscordEmbedSubtitle,
  content: DiscordEmbedContent,
  image: DiscordEmbedImage,
  gallery: DiscordEmbedGallery,
  button: DiscordEmbedButton,
  buttons: DiscordEmbedButtons,
});
