"use client";

/** Subtle architectural overlay — blueprint grid, aurora, chrome accents */
export default function HomeAmbientLayer() {
  return (
    <div className="home-ambient-layer pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden>
      <div className="home-aurora-blob home-aurora-blob--a" />
      <div className="home-aurora-blob home-aurora-blob--b" />
      <div className="home-blueprint-grid" />
      <div className="home-scanline-overlay" />
      <div className="home-vignette" />
    </div>
  );
}
