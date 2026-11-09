import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { isCalm } from "./entrance";

/*
  Physical count-up for the KPI numerals. Two modes off one hook:

  Entrance (first mount, one time per session): the value sweeps to its final
  figure over 800ms on an ease-out curve. Large figures start the sweep at 92% of
  the final value so they read as a settle rather than a slot machine; smaller
  figures start from zero.

  Diff (every target change after the entrance, e.g. a reporting-window switch): the
  value counts from wherever it currently sits to the new figure over 520ms, so the
  window switch reads as the instrument refocusing rather than a jump cut.

  Every frame is returned raw so the caller re-runs it through the format engine
  (grouping and thin spaces stay intact throughout). Calm loads (already entered, no
  JS) and reduced-motion users get final values with no animation, in either mode.
  State starts at 0 so the server HTML and first client render agree.
*/

const ENTRANCE_MS = 800;
const DIFF_MS = 520;
// At or above this magnitude the entrance settles from 92% instead of counting up.
const LARGE = 1000;

export interface CountUp {
  value: number;
  /* True once the entrance sweep has landed. Delta, context, and meter fill key
     off this so they follow the value on first appearance. */
  done: boolean;
  /* True once a real entrance sweep has played; keeps followers present (no
     re-fade) through later diff morphs. */
  playing: boolean;
}

export function useCountUp(target: number): CountUp {
  const [value, setValue] = useState(0);
  const [done, setDone] = useState(false);
  const [playing, setPlaying] = useState(false);
  const frameRef = useRef(0);
  const valueRef = useRef(0);
  // Whether the one-time entrance sweep has already run.
  const enteredRef = useRef(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const snap = () => {
      cancelAnimationFrame(frameRef.current);
      valueRef.current = target;
      setValue(target);
      setDone(true);
    };

    if (isCalm() || reduceMotion) {
      enteredRef.current = true;
      snap();
      return;
    }

    const entrance = !enteredRef.current;
    const from = entrance
      ? Math.abs(target) >= LARGE
        ? target * 0.92
        : 0
      : valueRef.current;
    const duration = entrance ? ENTRANCE_MS : DIFF_MS;

    if (entrance) {
      enteredRef.current = true;
      setPlaying(true);
      setDone(false);
    }

    valueRef.current = from;
    setValue(from);
    const startTime = performance.now();

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // easeOutCubic: a fast approach that decelerates into the final figure.
      const eased = 1 - Math.pow(1 - t, 3);
      const current = from + (target - from) * eased;
      valueRef.current = current;
      setValue(current);
      if (t < 1) {
        frameRef.current = requestAnimationFrame(tick);
      } else {
        valueRef.current = target;
        setValue(target);
        setDone(true);
      }
    };

    cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameRef.current);
  }, [target, reduceMotion]);

  return { value, done, playing };
}
