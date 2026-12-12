"use client";

import { useEffect, useState } from "react";

const WORDS = ["game", "achievement", "trophy", "collection", "cartridge", "disk", "console", "platinum"];

/**
 * Swaps the word every 5 seconds. Every word sits in the same grid cell, so the
 * slot is always as wide as the longest one and the heading never reflows.
 */
export function RotatingWord() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setIndex((current) => (current + 1) % WORDS.length), 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <span className="inline-grid">
      {WORDS.map((word, wordIndex) => (
        // The design guide says nothing animates in; this fade is a deliberate exception for the hero.
        // visibility flips at the end of the fade-out, so the two words cross-fade.
        <span
          key={word}
          className={`[grid-area:1/1] transition-[opacity,filter,visibility] duration-700 ease-out ${wordIndex === index ? "" : "invisible opacity-0 blur-sm"}`}
        >
          {word}
        </span>
      ))}
    </span>
  );
}
