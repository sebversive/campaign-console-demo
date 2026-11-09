import type { Delta, WindowData } from "../data/flight";
import { budget, dealerAccounts, contractorConsideration } from "../data/flight";
import { money, moneyCompact, compact, pct, delta } from "../utils/format";
import { useCountUp } from "../utils/useCountUp";
import { DeltaUp, DeltaDown } from "./icons";
import { Meter } from "./Meter";
import { useReveal } from "../utils/entrance";

/*
  A tile's delta and context line follow its numeral: they fade in 150ms after the
  count-up settles. On a calm load (no sweep played) they are simply present with
  no transition.
*/
function followerProps(playing: boolean, done: boolean) {
  return {
    className: playing
      ? `transition-opacity duration-300 ${done ? "opacity-100" : "opacity-0"}`
      : "",
    style: (playing && done ? { transitionDelay: "150ms" } : undefined) as
      | React.CSSProperties
      | undefined,
  };
}

/*
  Plain delta: a colored arrow plus percentage, no tinted pill. The arrow shows
  the direction of change; the color shows whether that change is good. CPM and
  other lower-is-better metrics stay green on a decrease.
*/
function DeltaChip({ delta: d }: { delta: Delta }) {
  const { value, lowerIsBetter = false } = d;
  const isGood = lowerIsBetter ? value < 0 : value > 0;
  const isUp = value > 0;

  // Rule 4: the direction chevron reads up or down; its color reads good or bad,
  // green for favorable and the accent red for unfavorable.
  return (
    <span
      className={`u-delta inline-flex shrink-0 items-center gap-1 ${
        isGood ? "text-good" : "text-accent"
      }`}
    >
      {isUp ? <DeltaUp /> : <DeltaDown />}
      {delta(value)}
    </span>
  );
}

interface TileProps {
  label: string;
  value: number;
  format: (v: number) => string;
  context: string;
  delta: Delta;
  /*
    One long label ("Qualified Contractor Actions") is a hair too wide for the card
    at 1440px and would wrap. The eyebrow utility sets a 0.1em tracking; for that
    single tile we tighten it back via an inline letter-spacing (which overrides
    the utility) and hold it on one line. Left false, the tile is standard.
  */
  tightLabel?: boolean;
}

function KpiTile({ label, value, format, context, delta, tightLabel }: TileProps) {
  const { value: shown, done, playing } = useCountUp(value);
  const follow = followerProps(playing, done);

  return (
    <div className="flex flex-col card card-static p-6">
      <span
        className="u-eyebrow"
        style={tightLabel ? { letterSpacing: "-0.02em", whiteSpace: "nowrap" } : undefined}
      >
        {label}
      </span>
      {/* Rule 8: the value and its delta share a baseline. The numeral counts up
          on entrance; the delta follows once it settles. */}
      <div className="mt-3 flex items-baseline gap-2">
        <span className="u-kpi">{format(shown)}</span>
        <span className={`inline-flex ${follow.className}`} style={follow.style}>
          <DeltaChip delta={delta} />
        </span>
      </div>
      <span className={`u-body mt-2 ${follow.className}`} style={follow.style}>
        {context}
      </span>
    </div>
  );
}

/*
  Progress tile: a hero value with a thin delivered/progress bar instead of a
  delta. Used for spend delivered against budget and for the campaign-objective
  metrics that track toward a target. An optional marker shows an on-pace point.
*/
function ProgressTile({
  label,
  value,
  format,
  context,
  fillPct,
  markerPct,
  meterIndex,
  pulseTip,
}: {
  label: string;
  value: number;
  format: (v: number) => string;
  context: string;
  fillPct: number;
  markerPct?: number;
  meterIndex: number;
  pulseTip?: boolean;
}) {
  const { value: shown, done, playing } = useCountUp(value);
  const follow = followerProps(playing, done);

  return (
    <div className="flex flex-col card card-static p-6">
      <span className="u-eyebrow">{label}</span>
      <span className="u-kpi mt-3">{format(shown)}</span>
      <span className={`u-body mt-2 ${follow.className}`} style={follow.style}>
        {context}
      </span>

      {/* Goal-tracking meter: its fill begins in sync with the value settling,
          via start={done}. */}
      <Meter
        className="mt-4"
        value={fillPct}
        max={100}
        index={meterIndex}
        goalTracking
        markerPct={markerPct}
        start={done}
        pulseTip={pulseTip}
      />
    </div>
  );
}

export function KpiStrip({ window }: { window: WindowData }) {
  const { totals } = window;

  const accountsPct = Math.round(
    (dealerAccounts.current / dealerAccounts.target) * 100,
  );
  const considerationPct = Math.round(
    (contractorConsideration.current / contractorConsideration.target) * 100,
  );

  // The KPI strip is the third beat of the power-on sequence: its cards rise and
  // fade with a 70ms stagger.
  const stripRef = useReveal<HTMLDivElement>("seq", { delay: 240 });

  return (
    <div
      ref={stripRef}
      data-reveal-group=""
      style={{ "--rs": "70ms", "--ry": "14px", "--rd": "450ms" } as React.CSSProperties}
      aria-label="Key performance indicators"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
    >
      <ProgressTile
        label="Media Spend vs Budget"
        value={budget.spent}
        format={moneyCompact}
        context={`${pct(budget.deliveredPct)} of ${moneyCompact(
          budget.total,
        )} delivered`}
        fillPct={budget.deliveredPct * 100}
        markerPct={budget.onPacePct * 100}
        meterIndex={0}
        pulseTip
      />
      <KpiTile
        label="Contractor Reach"
        value={totals.totalImpressions}
        format={compact}
        context="impressions delivered across channels"
        delta={totals.deltas.impressions}
      />
      <KpiTile
        label="Qualified Contractor Actions"
        value={totals.qualifiedActions}
        format={compact}
        context={`${money(totals.costPerAction)} cost per action`}
        delta={totals.deltas.qualifiedActions}
        tightLabel
      />
      <ProgressTile
        label="New Dealer Accounts"
        value={dealerAccounts.current}
        format={compact}
        context={`tracking to ${compact(dealerAccounts.target)} account target`}
        fillPct={accountsPct}
        meterIndex={1}
      />
      <ProgressTile
        label="Contractor Consideration"
        value={contractorConsideration.current}
        format={(v) => pct(v, 1)}
        context={`tracking to ${pct(
          contractorConsideration.target,
          0,
        )} consideration goal`}
        fillPct={considerationPct}
        meterIndex={2}
      />
    </div>
  );
}
