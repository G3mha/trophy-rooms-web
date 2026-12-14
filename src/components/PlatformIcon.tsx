"use client";

import type { ComponentProps } from "react";
import { AppImage } from "./AppImage";

type PlatformIconProps = Omit<ComponentProps<typeof AppImage>, "src" | "alt" | "title"> & {
  slug: string;
  /**
   * Becomes the alt text and tooltip. Leave it out when text beside the icon
   * already names the platform, or screen readers announce it twice.
   */
  name?: string | null;
};

/** A platform's logo. Shows `fallback`, or nothing, if the image can't load. */
export function PlatformIcon({ slug, name, ...props }: PlatformIconProps) {
  return (
    <AppImage
      {...props}
      src={`/platforms/${slug}.svg`}
      alt={name ?? ""}
      title={name ?? undefined}
    />
  );
}

/**
 * Platform logos in place of their names, once each, for a card or row line.
 * They sit inline, so text after them still truncates and clamps with the line.
 */
export function PlatformIcons({ platforms }: { platforms: { slug: string; name: string }[] }) {
  const unique = [...new Map(platforms.map((platform) => [platform.slug, platform])).values()];
  return (
    <>
      {unique.map(({ slug, name }) => (
        <PlatformIcon
          key={slug}
          slug={slug}
          name={name}
          className="mr-1.5 inline-block size-4 align-middle"
          // A missing icon file falls back to the name, so the platform never silently drops out
          fallback={<span className="mr-1.5">{name}</span>}
        />
      ))}
    </>
  );
}
