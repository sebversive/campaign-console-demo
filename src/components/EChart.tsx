import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import * as echarts from "echarts/core";
import { isCalm } from "../utils/entrance";
import {
  LineChart,
  LinesChart,
  BarChart,
  PieChart,
  RadarChart,
  SankeyChart,
  GaugeChart,
  HeatmapChart,
  TreemapChart,
} from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  MarkLineComponent,
  MarkPointComponent,
  VisualMapComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import type { ECOption } from "../utils/chartTheme";

/*
  Thin React wrapper around ECharts core. Only the chart and component modules the
  dashboard uses are registered, to keep the bundle lean. ECharts must run client
  side only: registration is a pure call (no DOM), and echarts.init is invoked only
  inside an effect once the container has a measured width, reusing the existing
  ResizeObserver measured-width pattern. During SSR this renders an empty sized div
  with no init, so there is no window/document access and no hydration mismatch.
*/

let registered = false;
function ensureRegistered() {
  if (registered) return;
  echarts.use([
    LineChart,
    LinesChart,
    BarChart,
    PieChart,
    RadarChart,
    SankeyChart,
    GaugeChart,
    HeatmapChart,
    TreemapChart,
    GridComponent,
    TooltipComponent,
    LegendComponent,
    MarkLineComponent,
    MarkPointComponent,
    VisualMapComponent,
    CanvasRenderer,
  ]);
  registered = true;
}

export type EChartInstance = ReturnType<typeof echarts.init>;

interface EChartProps {
  option: ECOption;
  height: number;
  ariaLabel?: string;
  /* Called once with the ECharts instance after it initializes, so an external
     control (a custom legend) can dispatch actions against it. */
  onInit?: (chart: EChartInstance) => void;
  /*
    Whether an option update replaces the chart (true, the default, a full redraw)
    or merges into it (false, so ECharts diffs old to new and morphs the marks via
    animationDurationUpdate). Pass false only when the series structure is stable and
    just the data changed, e.g. a reporting-window switch.
  */
  notMerge?: boolean;
}

export function EChart({
  option,
  height,
  ariaLabel,
  onInit,
  notMerge = true,
}: EChartProps) {
  const elRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<ReturnType<typeof echarts.init> | null>(null);
  const [width, setWidth] = useState(0);
  // The chart holds its build until its card has entered: armed flips true a beat
  // after the container scrolls into view, so ECharts' own build animation layers
  // on top of a settled card. When the page is calm (already entered, no JS, or
  // reduced motion) it arms at once and renders without animation.
  const [armed, setArmed] = useState(false);
  const reduceMotion = useReducedMotion();

  // Measure the container; the chart only initializes once width is known.
  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      setWidth(Math.floor(entries[0].contentRect.width));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Arm the chart once its card is in view (plus a beat for the reveal to finish).
  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    if (isCalm()) {
      setArmed(true);
      return;
    }
    let timer = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          timer = window.setTimeout(() => setArmed(true), 480);
        }
      },
      { threshold: 0.1 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  // Initialize on first measured width once armed, then keep size and option in
  // sync. Reduced motion drops ECharts' build animation.
  useEffect(() => {
    const el = elRef.current;
    if (!el || width === 0 || !armed) return;
    ensureRegistered();
    if (!chartRef.current) {
      chartRef.current = echarts.init(el, undefined, {
        renderer: "canvas",
        width,
        height,
      });
      onInit?.(chartRef.current);
    } else {
      chartRef.current.resize({ width, height });
    }
    chartRef.current.setOption(
      reduceMotion ? { ...option, animation: false } : option,
      notMerge,
    );
  }, [width, height, option, armed, reduceMotion, notMerge]);

  // Dispose on unmount.
  useEffect(
    () => () => {
      chartRef.current?.dispose();
      chartRef.current = null;
    },
    [],
  );

  return (
    <div
      ref={elRef}
      style={{ width: "100%", height }}
      role="img"
      aria-label={ariaLabel}
    />
  );
}
