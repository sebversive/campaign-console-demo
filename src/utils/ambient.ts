/*
  Ambient motion tuning. Every barely-alive animation on the dashboard reads its
  intensity from here so the whole system can be dialed in one place, or killed.

  The amplitudes are deliberately subliminal: the page should read as monitoring,
  not animate at you. Rule of thumb from the brief: if a viewer consciously notices
  any of this within five seconds, halve the offending value below.

  AMBIENT_ENABLED is the master switch. Set it to false and all of it stops: the
  JS-driven effects short-circuit via ambientOn(), and the CSS-driven ones (the
  live dot, the meter tip) are made static by the components that own them.

  Reduced motion also stops everything: ambientOn() returns false under it, and the
  global @media (prefers-reduced-motion) block in global.css zeroes CSS animations.
*/

export const AMBIENT_ENABLED = true;

export const AMBIENT = {
  // Prompt 9 live dot (CSS .live-dot). Period mirrored here for reference; the
  // keyframe itself lives in global.css.
  liveDot: { period: 3 },
  // Media Spend meter tip glow: opacity breathes by +/- pct over `period` seconds.
  meterTip: { period: 4, pct: 0.15 },
  // Trend standout comet: one symbol travels the accent line once per `period`
  // seconds, `symbolSize`px, at `opacity`.
  trendComet: { period: 14, opacity: 0.5, symbolSize: 3 },
  // Sankey accent final node: shadowBlur eases between `from` and `to` over
  // `period` seconds (a full there-and-back cycle).
  sankeyGlow: { period: 5, from: 10, to: 16 },
} as const;

/*
  Whether JS-driven ambient motion should run right now. False on the server, when
  the master switch is off, or when the viewer prefers reduced motion.
*/
export function ambientOn(): boolean {
  if (!AMBIENT_ENABLED) return false;
  if (typeof window === "undefined") return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
