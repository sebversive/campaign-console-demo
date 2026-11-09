import { motion, useReducedMotion } from "motion/react";
import { isCalm } from "../utils/entrance";
import { AMBIENT, AMBIENT_ENABLED } from "../utils/ambient";

/*
  The one shared meter. Every progress or magnitude bar in the dashboard renders
  through this component so the track, fill, tip glow, and mount animation stay
  identical everywhere.

  The default fill is a steel gradient. A goal-tracking meter (one measuring
  progress toward a target) switches its far stop to the accent once it passes
  85 percent of the target, a quiet "closing in" signal. On mount the fill sweeps
  from zero to its value over 900ms, staggered 60ms per meter index.

  The "inline" variant is a trackless magnitude wash for a table cell: a faint,
  caller-positioned fill with no track, tip, animation, or microcopy. It shares
  the same value-to-percent math and nothing else.
*/

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

interface MeterProps {
  /* Filled amount and its full-scale reference. pct = value / max. */
  value: number;
  max?: number;
  /* Position among sibling meters, for the 60ms mount stagger. */
  index?: number;
  /* Track height in px. The shared default is 5. */
  height?: number;
  /* Progress-toward-a-target meter: turns accent past 85 percent. */
  goalTracking?: boolean;
  /* Optional above-track microcopy. */
  label?: string;
  valueLabel?: string;
  /* Optional on-pace tick, as a percent of the track. */
  markerPct?: number;
  variant?: "meter" | "inline";
  className?: string;
  /*
    Gate for the fill sweep. Left true (the default) the meter fills on mount.
    KPI cards pass start={valueSettled} so the fill begins in sync with the card's
    count-up landing rather than ahead of it. Ignored when the page is calm or the
    user prefers reduced motion, where the fill is placed instantly.
  */
  start?: boolean;
  /*
    Ambient tip breath. When true (and ambient motion is enabled), the tip glow
    eases its opacity by +/- a subliminal amount. Used for the Media Spend meter.
  */
  pulseTip?: boolean;
}

export function Meter({
  value,
  max = 1,
  index = 0,
  height = 5,
  goalTracking = false,
  label,
  valueLabel,
  markerPct,
  variant = "meter",
  className = "",
  start = true,
  pulseTip = false,
}: MeterProps) {
  // Ambient tip breath: opacity oscillates by +/- pct/2 around a 0.925 midpoint.
  const tipBreathes = pulseTip && AMBIENT_ENABLED;
  const tipVars = tipBreathes
    ? ({
        "--tip-dur": `${AMBIENT.meterTip.period}s`,
        "--tip-min": 0.925 - AMBIENT.meterTip.pct / 2,
        "--tip-max": 0.925 + AMBIENT.meterTip.pct / 2,
      } as React.CSSProperties)
    : undefined;
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  // Calm loads and reduced motion place the fill at its value rather than sweeping
  // it in; otherwise the sweep waits for `start`.
  const reduceMotion = useReducedMotion();
  const instant = reduceMotion || isCalm();
  const filled = instant || start;

  if (variant === "inline") {
    return (
      <span
        aria-hidden="true"
        className={`pointer-events-none rounded-sm ${className}`}
        style={{
          width: `${pct}%`,
          background: "color-mix(in srgb, var(--s1) 14%, transparent)",
        }}
      />
    );
  }

  const past85 = goalTracking && pct > 85;
  const fill = past85
    ? "linear-gradient(90deg, var(--s1), var(--accent))"
    : "linear-gradient(90deg, var(--s1), #A7BBFF)";
  // Tip glow matches the fill's leading color at 0.55 alpha.
  const tipColor = past85
    ? "color-mix(in srgb, var(--accent) 55%, transparent)"
    : "color-mix(in srgb, #A7BBFF 55%, transparent)";

  return (
    <div className={className}>
      {label || valueLabel ? (
        <div className="mb-1 flex items-center justify-between">
          <span className="text-[11px] text-faint">{label}</span>
          <span className="text-[11px] text-muted tnum">{valueLabel}</span>
        </div>
      ) : null}
      <div
        className="relative w-full rounded-full"
        style={{
          height,
          background: "rgba(255,255,255,0.07)",
          boxShadow: "inset 0 1px 1px rgba(0,0,0,0.4)",
        }}
      >
        <motion.div
          className="meter-fill absolute inset-y-0 left-0 rounded-full"
          style={{
            backgroundImage: fill,
            // 1px lighter top edge highlight.
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.25)",
          }}
          initial={{ width: instant ? `${pct}%` : 0 }}
          animate={{ width: filled ? `${pct}%` : 0 }}
          transition={
            instant
              ? { duration: 0 }
              : { duration: 0.9, ease: EASE_OUT, delay: index * 0.06 }
          }
        >
          {/* Soft glow dot riding the leading edge of the fill. On the Media Spend
              meter it breathes almost imperceptibly (ambient). */}
          <span
            className={`pointer-events-none absolute top-1/2 ${tipBreathes ? "ambient-tip" : ""}`}
            style={{
              right: -4,
              width: 8,
              height: 8,
              borderRadius: 999,
              transform: "translateY(-50%)",
              background: tipColor,
              filter: "blur(6px)",
              ...tipVars,
            }}
            aria-hidden="true"
          />
        </motion.div>
        {markerPct !== undefined ? (
          <div
            className="absolute w-px bg-muted"
            style={{ left: `${markerPct}%`, top: -3, height: height + 6 }}
            aria-hidden="true"
            title="On-pace target"
          />
        ) : null}
      </div>
    </div>
  );
}
