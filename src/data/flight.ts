/*
  Mock flight data for the McCormick for Chefs demo dashboard.
  Front-end only. Every value on screen originates here. Nothing is fetched.

  This represents the FY26 US Spices "house of blends" multibrand campaign for
  McCormick for Chefs, US foodservice. Priority blends in scope are Grill Mates
  Montreal Steak Seasoning, Culinary Everything Bagel Seasoning, Lawry's Seasoned
  Salt, and OLD BAY. The audience is independent restaurant operators, 1 to 19
  units, in Bar & Grill, Mexican, and Italian concepts.

  This is the bull case: execution going well. Every trend moves up and to the
  right, conversion is healthy at each step, and spend pacing is efficient. The
  numbers are tuned to a believable best-case, never fantastical.

  The dataset supports three reporting windows: the full flight to date (default),
  the last 30 days, and the last 7 days. The full-flight numbers are the source of
  truth; the shorter windows are derived from them by scaling each channel's spend
  to roughly the window proportion and recomputing every derived field so each row
  stays internally consistent.
*/

export type WindowKey = "flight" | "30d" | "7d";

export interface Channel {
  name: string;
  spend: number;
  /** Cost per mille. Null for channels not bought on an impression basis. */
  cpm: number | null;
  /** Null for channels with no measured impressions (events, search). */
  impressions: number | null;
  /** Click-through rate as a fraction (0.0061 = 0.61%). Null when N/A. */
  ctr: number | null;
  clicks: number | null;
  qualifiedActions: number | null;
}

/** A KPI delta expressed as a fraction (0.142 = +14.2%). */
export interface Delta {
  /** Signed fraction of period-over-period change. */
  value: number;
  /**
   * When true, a decrease is the good outcome (e.g. CPM). Drives the
   * green/red coloring independently of the arrow direction.
   */
  lowerIsBetter?: boolean;
}

export interface WindowTotals {
  totalImpressions: number;
  blendedCpm: number;
  engagedSessions: number;
  qualifiedActions: number;
  costPerAction: number;
  deltas: {
    impressions: Delta;
    blendedCpm: Delta;
    engagedSessions: Delta;
    qualifiedActions: Delta;
  };
}

export interface SeriesPoint {
  /** ISO date (YYYY-MM-DD). */
  date: string;
  spend: number;
  impressions: number;
  qualifiedActions: number;
}

/** One response channel's rising time series, with its palette slot. */
export interface ChannelSeries {
  name: string;
  colorKey: "s1" | "s2" | "s3";
  points: SeriesPoint[];
}

export interface WindowData {
  key: WindowKey;
  /** Human label used in the dropdown and as the table subtitle. */
  label: string;
  channels: Channel[];
  totals: WindowTotals;
  /** Per-channel rising series for the three digital response channels. */
  channelSeries: ChannelSeries[];
}

/*
  The Media Spend vs Budget tile is window-independent: it always reflects the full
  flight. 450,000 delivered of a 700,000 budget is 64 percent delivered, pacing
  efficiently under plan. The total sits inside the RFP's 600,000 to 800,000 band.
*/
export const budget = {
  spent: 450000,
  total: 700000,
  deliveredPct: 0.64,
  onPacePct: 0.67,
};

/*
  Full-flight channel rows for the Spices foodservice media mix. Every other window
  is derived from these. Channel spends sum to the delivered total (450,000).
*/
const baseChannels: Channel[] = [
  {
    name: "Distributor Media",
    spend: 143000,
    cpm: 18,
    impressions: 7944444,
    ctr: 0.005,
    clicks: 39722,
    qualifiedActions: 1625,
  },
  {
    name: "Trade Publications",
    spend: 20000,
    cpm: 30,
    impressions: 666667,
    ctr: null,
    clicks: null,
    qualifiedActions: null,
  },
  {
    name: "Programmatic",
    spend: 104000,
    cpm: 14,
    impressions: 7428571,
    ctr: 0.0042,
    clicks: 31200,
    qualifiedActions: 1170,
  },
  {
    name: "Paid Social (chef content)",
    spend: 78000,
    cpm: 16,
    impressions: 4875000,
    ctr: 0.006,
    clicks: 29250,
    qualifiedActions: 1105,
  },
  {
    name: "Influencer",
    spend: 46000,
    cpm: 22,
    impressions: 2090909,
    ctr: null,
    clicks: null,
    qualifiedActions: null,
  },
  {
    name: "Paid Search & Social",
    spend: 33000,
    cpm: null,
    impressions: null,
    ctr: null,
    clicks: 17160,
    qualifiedActions: 1320,
  },
  {
    name: "Events & Sponsorship",
    spend: 26000,
    cpm: null,
    impressions: null,
    ctr: null,
    clicks: null,
    qualifiedActions: null,
  },
];

/*
  Derive a window's channel rows. Each channel's spend is scaled by a per-channel
  factor; impressions and clicks are recomputed from the unchanged rates so the
  row is self-consistent. Qualified actions scale by spend factor times a small
  efficiency boost (recent windows convert a little better). Null fields stay null.
*/
function deriveChannels(spendFactors: number[], qaBoost: number): Channel[] {
  return baseChannels.map((c, i) => {
    const f = spendFactors[i];
    const spend = Math.round(c.spend * f);

    const impressions =
      c.impressions === null || c.cpm === null
        ? null
        : Math.round((spend / c.cpm) * 1000);

    let clicks: number | null;
    if (c.clicks === null) {
      clicks = null;
    } else if (c.ctr !== null && impressions !== null) {
      clicks = Math.round(impressions * c.ctr);
    } else {
      // Channels with clicks but no impression base (search) scale by spend.
      clicks = Math.round(c.clicks * f);
    }

    const qualifiedActions =
      c.qualifiedActions === null
        ? null
        : Math.round(c.qualifiedActions * f * qaBoost);

    return {
      name: c.name,
      spend,
      cpm: c.cpm,
      impressions,
      ctr: c.ctr,
      clicks,
      qualifiedActions,
    };
  });
}

/*
  Aggregate a channel set the way the dashboard reports it. Blended CPM is total
  impression-channel spend over total impressions; blended CTR is measured only
  across channels that carry clickable, impression-served inventory; cost per
  action is the spend of channels that drive qualified actions over those actions.
*/
export function channelTotals(channels: Channel[]) {
  const spend = channels.reduce((s, c) => s + c.spend, 0);
  const impressions = channels.reduce((s, c) => s + (c.impressions ?? 0), 0);

  const impressionSpend = channels
    .filter((c) => c.impressions !== null)
    .reduce((s, c) => s + c.spend, 0);
  const blendedCpm = impressions ? (impressionSpend / impressions) * 1000 : 0;

  const clickable = channels.filter((c) => c.ctr !== null);
  const clickableImpressions = clickable.reduce(
    (s, c) => s + (c.impressions ?? 0),
    0,
  );
  const blendedCtr = clickableImpressions
    ? clickable.reduce((s, c) => s + (c.clicks ?? 0), 0) / clickableImpressions
    : 0;

  const clicks = channels.reduce((s, c) => s + (c.clicks ?? 0), 0);
  const qualifiedActions = channels.reduce(
    (s, c) => s + (c.qualifiedActions ?? 0),
    0,
  );

  const actionSpend = channels
    .filter((c) => c.qualifiedActions !== null)
    .reduce((s, c) => s + c.spend, 0);
  const costPerAction = qualifiedActions ? actionSpend / qualifiedActions : 0;

  return {
    spend,
    impressions,
    blendedCpm,
    blendedCtr,
    clicks,
    qualifiedActions,
    costPerAction,
  };
}

/*
  Rising weights: a normalized distribution that increases across the window, so
  every plotted line trends up and to the right. The quadratic term gives the
  efficient channel a compounding, accelerating curve. Deterministic, so server
  and client renders match.
*/
function risingWeights(count: number, growth: number, curve: number): number[] {
  const raw = Array.from(
    { length: count },
    (_, i) => 1 + growth * i + curve * i * i,
  );
  const sum = raw.reduce((a, b) => a + b, 0);
  return raw.map((w) => w / sum);
}

interface ResponseDef {
  name: string;
  colorKey: "s1" | "s2" | "s3";
  spend: number;
  impressions: number;
  qa: number;
  growth: number;
  curve: number;
}

/*
  The three digital response channels plotted in the trend chart. Programmatic is
  the primary volume line; Paid Search & Social is the efficient standout, growing
  fastest with a compounding curve while converting at the lowest cost per action.
*/
const RESPONSE_DEFS: ResponseDef[] = [
  { name: "Programmatic", colorKey: "s1", spend: 104000, impressions: 7428571, qa: 1170, growth: 0.13, curve: 0.004 },
  { name: "Paid Social (chef content)", colorKey: "s2", spend: 78000, impressions: 4875000, qa: 1105, growth: 0.1, curve: 0.003 },
  { name: "Paid Search & Social", colorKey: "s3", spend: 33000, impressions: 462000, qa: 1320, growth: 0.09, curve: 0.016 },
];

function buildChannelSeries(
  count: number,
  startDate: string,
  stepDays: number,
  windowFactor: number,
): ChannelSeries[] {
  const startMs = Date.parse(`${startDate}T00:00:00Z`);
  const stepMs = stepDays * 86400000;
  const dates = Array.from({ length: count }, (_, i) =>
    new Date(startMs + i * stepMs).toISOString().slice(0, 10),
  );

  return RESPONSE_DEFS.map((def) => {
    const weights = risingWeights(count, def.growth, def.curve);
    const points: SeriesPoint[] = dates.map((date, i) => ({
      date,
      spend: Math.round(def.spend * windowFactor * weights[i]),
      impressions: Math.round(def.impressions * windowFactor * weights[i]),
      qualifiedActions: Math.round(def.qa * windowFactor * weights[i]),
    }));
    return { name: def.name, colorKey: def.colorKey, points };
  });
}

interface WindowDef {
  key: WindowKey;
  label: string;
  spendFactors: number[];
  qaBoost: number;
  engagedSessions: number;
  deltas: WindowTotals["deltas"];
  series: { count: number; start: string; stepDays: number; factor: number };
}

/*
  Window definitions. spendFactors run parallel to baseChannels (seven channels).
  The full flight uses factors of 1, which reproduces the source rows exactly.
  Every delta is favorable; CPM improves (lower is better), everything else grows.
*/
const windowDefs: WindowDef[] = [
  {
    key: "flight",
    label: "Full flight to date",
    spendFactors: [1, 1, 1, 1, 1, 1, 1],
    qaBoost: 1,
    engagedSessions: 34000,
    deltas: {
      impressions: { value: 0.142 },
      blendedCpm: { value: -0.045, lowerIsBetter: true },
      engagedSessions: { value: 0.186 },
      qualifiedActions: { value: 0.224 },
    },
    series: { count: 12, start: "2026-04-06", stepDays: 7, factor: 1 },
  },
  {
    key: "30d",
    label: "Last 30 days",
    spendFactors: [0.5, 0.52, 0.52, 0.51, 0.5, 0.55, 0.5],
    qaBoost: 1.04,
    engagedSessions: 17600,
    deltas: {
      impressions: { value: 0.09 },
      blendedCpm: { value: -0.025, lowerIsBetter: true },
      engagedSessions: { value: 0.12 },
      qualifiedActions: { value: 0.15 },
    },
    series: { count: 30, start: "2026-05-25", stepDays: 1, factor: 0.52 },
  },
  {
    key: "7d",
    label: "Last 7 days",
    spendFactors: [0.13, 0.135, 0.14, 0.13, 0.13, 0.16, 0.13],
    qaBoost: 1.06,
    engagedSessions: 4600,
    deltas: {
      impressions: { value: 0.05 },
      blendedCpm: { value: -0.012, lowerIsBetter: true },
      engagedSessions: { value: 0.07 },
      qualifiedActions: { value: 0.09 },
    },
    series: { count: 7, start: "2026-06-17", stepDays: 1, factor: 0.135 },
  },
];

function buildWindow(def: WindowDef): WindowData {
  const channels = deriveChannels(def.spendFactors, def.qaBoost);
  const agg = channelTotals(channels);

  const channelSeries = buildChannelSeries(
    def.series.count,
    def.series.start,
    def.series.stepDays,
    def.series.factor,
  );

  const totals: WindowTotals = {
    totalImpressions: agg.impressions,
    blendedCpm: agg.blendedCpm,
    engagedSessions: def.engagedSessions,
    qualifiedActions: agg.qualifiedActions,
    costPerAction: agg.costPerAction,
    deltas: def.deltas,
  };

  return { key: def.key, label: def.label, channels, totals, channelSeries };
}

/** All windows, keyed for direct lookup. */
export const windows: Record<WindowKey, WindowData> = {
  flight: buildWindow(windowDefs[0]),
  "30d": buildWindow(windowDefs[1]),
  "7d": buildWindow(windowDefs[2]),
};

/** Ordered list for the date-range dropdown. */
export const windowOrder: WindowKey[] = ["flight", "30d", "7d"];

/** Resolve the active window's data. */
export function getWindowData(key: WindowKey): WindowData {
  return windows[key];
}

/** Default window shown on load. */
export const defaultWindow: WindowKey = "flight";

/*
  Headline campaign-objective metrics, tracking toward RFP targets. Both are
  flight-level and framed as in-flight progress, not final outcomes. EA growth is
  estimated equivalent units against the 58,000 EA campaign target; operator
  consideration tracks toward the goal of 5 percent of existing operators buying
  one more blend.
*/
export const eaGrowth = {
  current: 41200,
  target: 58000,
};

export const operatorConsideration = {
  current: 0.032,
  target: 0.05,
};

/*
  Operator pipeline funnel. Flight-level. The full path from impression to a
  sales-qualified operator opportunity handed to a distributor or rep. Mid-funnel
  and late-funnel conversion are strong; the values are consistent with the flight
  totals (impressions, engaged operators, qualified actions).
*/
export interface FunnelStage {
  label: string;
  sub: string;
  value: number;
}

export const funnelStages: FunnelStage[] = [
  { label: "Impressions delivered", sub: "Total operator audience reached", value: 23005591 },
  { label: "Engaged operators", sub: "Clicked through to site", value: 34000 },
  { label: "Content & sample interactions", sub: "Recipes, spec sheets, samples", value: 12800 },
  { label: "Qualified operator actions", sub: "Sample or contact requests", value: 5220 },
  { label: "Sales-qualified operator opportunities", sub: "Handed to distributor or rep", value: 1279 },
];

/*
  Publications. Flight-level breakdown of the Trade Publications line by title.
  Trade Publications is reported in the channel table as a single line (20,000
  spend across 666,667 impressions); this splits that buy across the category's
  core foodservice operator titles. The split sums exactly to those Trade
  Publications totals, so the parts equal the whole, and CPM is derived per title.
*/
export interface Publication {
  title: string;
  spend: number;
  impressions: number;
  /** Cost per mille, derived: spend / impressions * 1000. */
  cpm: number;
}

const PUBLICATION_SPLIT: { title: string; spend: number; impressions: number }[] =
  [
    { title: "Nation's Restaurant News", spend: 6000, impressions: 200000 },
    { title: "Restaurant Business", spend: 4667, impressions: 153333 },
    { title: "FoodService Director", spend: 3833, impressions: 123333 },
    { title: "Flavor & The Menu", spend: 3167, impressions: 126667 },
    { title: "Winsight Grocery Business", spend: 2333, impressions: 63334 },
  ];

export const publications: Publication[] = PUBLICATION_SPLIT.map((p) => ({
  ...p,
  cpm: (p.spend / p.impressions) * 1000,
}));

const publicationsSpend = publications.reduce((s, p) => s + p.spend, 0);
const publicationsImpressions = publications.reduce(
  (s, p) => s + p.impressions,
  0,
);

export const publicationsTotals = {
  spend: publicationsSpend,
  impressions: publicationsImpressions,
  titles: publications.length,
  blendedCpm: (publicationsSpend / publicationsImpressions) * 1000,
};

/*
  Response. Flight-level breakdown of operator conversion behavior. Qualified
  operator actions are unpacked into the specific foodservice event types; the
  counts sum exactly to the qualified-actions total carried by the funnel and the
  channel table (5,220). The source view attributes those actions to the channels
  that drove them (Distributor Media 1,625, Programmatic 1,170, Paid Social 1,105,
  Paid Search & Social 1,320). Engaged operators and content interactions are read
  from the funnel so the conversion path stays consistent.
*/
export interface ResponseEvent {
  name: string;
  count: number;
}

export const responseEvents: ResponseEvent[] = [
  { name: "Sample & spec requests", count: 1566 },
  { name: "Distributor-locator clicks", count: 1305 },
  { name: "McCormick for Chefs signups", count: 1018 },
  { name: "Recipe & menu-spec downloads", count: 835 },
  { name: "Rep contact requests", count: 496 },
];

export interface ResponseSource {
  channel: string;
  actions: number;
}

export const responseBySource: ResponseSource[] = [
  { channel: "Distributor Media", actions: 1625 },
  { channel: "Programmatic", actions: 1170 },
  { channel: "Paid Social (chef content)", actions: 1105 },
  { channel: "Paid Search & Social", actions: 1320 },
];

export const responseTotals = {
  engagedSessions: funnelStages[1].value,
  contentInteractions: funnelStages[2].value,
  qualifiedActions: responseEvents.reduce((s, e) => s + e.count, 0),
};
