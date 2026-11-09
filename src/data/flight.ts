/*
  Mock flight data for the Northline Pro Tools demo dashboard.
  Front-end only. Every value on screen originates here. Nothing is fetched.

  This represents the "Pro Contractor Launch" campaign for Northline Pro Tools,
  US Trade and Contractor. Priority products in scope are the Northline 20V Impact
  Driver Kit, ProSeries Cable Stripper, ThermaSeal Pipe Press, and the Northline
  Jobsite Radio. The audience is independent contractors and small trade firms,
  1 to 25 employees, in electrical, plumbing, and HVAC.

  This is the bull case: execution going well. Every trend moves up and to the
  right, conversion is healthy at each step, and spend pacing is efficient. The
  numbers are tuned to a believable best case for B2B trade media, never
  fantastical.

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
  /** Click-through rate as a fraction (0.0045 = 0.45%). Null when N/A. */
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
  avgCpm: number;
  engagedSessions: number;
  qualifiedActions: number;
  costPerAction: number;
  deltas: {
    impressions: Delta;
    avgCpm: Delta;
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
  flight. 422,400 delivered of a 640,000 budget is 66 percent delivered, pacing
  efficiently just under the 69 percent on-pace marker.
*/
export const budget = {
  spent: 422400,
  total: 640000,
  deliveredPct: 422400 / 640000,
  onPacePct: 0.69,
};

/*
  Full-flight channel rows for the trade and contractor media mix. Every other
  window is derived from these. Channel spends sum to the delivered total
  (422,400). Impressions are spend / CPM * 1000 and clicks are impressions * CTR,
  so each row is self-consistent.
*/
const baseChannels: Channel[] = [
  {
    name: "Dealer and Distributor Media",
    spend: 128000,
    cpm: 24,
    impressions: 5333333,
    ctr: 0.0045,
    clicks: 24000,
    qualifiedActions: 1540,
  },
  {
    name: "Trade Publications",
    spend: 22000,
    cpm: 44,
    impressions: 500000,
    ctr: null,
    clicks: null,
    qualifiedActions: null,
  },
  {
    name: "Programmatic",
    spend: 92000,
    cpm: 12,
    impressions: 7666667,
    ctr: 0.0038,
    clicks: 29133,
    qualifiedActions: 1010,
  },
  {
    name: "Paid Social (jobsite content)",
    spend: 66000,
    cpm: 11,
    impressions: 6000000,
    ctr: 0.0052,
    clicks: 31200,
    qualifiedActions: 905,
  },
  {
    name: "Influencer (trade creators)",
    spend: 38400,
    cpm: 26,
    impressions: 1476923,
    ctr: null,
    clicks: null,
    qualifiedActions: null,
  },
  {
    name: "Paid Search and Social",
    spend: 34000,
    cpm: null,
    impressions: null,
    ctr: null,
    clicks: 13600,
    qualifiedActions: 1165,
  },
  {
    name: "Trade Shows and Sponsorship",
    spend: 42000,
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
  Aggregate a channel set the way the dashboard reports it. Average CPM is total
  impression-channel spend over total impressions; average CTR is measured only
  across channels that carry clickable, impression-served inventory; cost per
  action is the spend of channels that drive qualified actions over those actions.
*/
export function channelTotals(channels: Channel[]) {
  const spend = channels.reduce((s, c) => s + c.spend, 0);
  const impressions = channels.reduce((s, c) => s + (c.impressions ?? 0), 0);

  const impressionSpend = channels
    .filter((c) => c.impressions !== null)
    .reduce((s, c) => s + c.spend, 0);
  const avgCpm = impressions ? (impressionSpend / impressions) * 1000 : 0;

  const clickable = channels.filter((c) => c.ctr !== null);
  const clickableImpressions = clickable.reduce(
    (s, c) => s + (c.impressions ?? 0),
    0,
  );
  const avgCtr = clickableImpressions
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
    avgCpm,
    avgCtr,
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
  the primary volume line; Paid Search and Social is the efficient standout,
  growing fastest with a compounding curve while converting at the lowest cost per
  action. Spend and qualified actions match the channel rows above; search
  impressions (not carried in the table) assume a 3.2 percent search CTR.
*/
const RESPONSE_DEFS: ResponseDef[] = [
  { name: "Programmatic", colorKey: "s1", spend: 92000, impressions: 7666667, qa: 1010, growth: 0.13, curve: 0.004 },
  { name: "Paid Social (jobsite content)", colorKey: "s2", spend: 66000, impressions: 6000000, qa: 905, growth: 0.1, curve: 0.003 },
  { name: "Paid Search and Social", colorKey: "s3", spend: 34000, impressions: 425000, qa: 1165, growth: 0.09, curve: 0.016 },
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
    engagedSessions: 30500,
    deltas: {
      impressions: { value: 0.138 },
      avgCpm: { value: -0.041, lowerIsBetter: true },
      engagedSessions: { value: 0.172 },
      qualifiedActions: { value: 0.211 },
    },
    series: { count: 12, start: "2026-04-06", stepDays: 7, factor: 1 },
  },
  {
    key: "30d",
    label: "Last 30 days",
    spendFactors: [0.5, 0.52, 0.52, 0.51, 0.5, 0.55, 0.5],
    qaBoost: 1.04,
    engagedSessions: 15900,
    deltas: {
      impressions: { value: 0.086 },
      avgCpm: { value: -0.022, lowerIsBetter: true },
      engagedSessions: { value: 0.114 },
      qualifiedActions: { value: 0.143 },
    },
    series: { count: 30, start: "2026-05-25", stepDays: 1, factor: 0.52 },
  },
  {
    key: "7d",
    label: "Last 7 days",
    spendFactors: [0.13, 0.135, 0.14, 0.13, 0.13, 0.16, 0.13],
    qaBoost: 1.06,
    engagedSessions: 4100,
    deltas: {
      impressions: { value: 0.048 },
      avgCpm: { value: -0.011, lowerIsBetter: true },
      engagedSessions: { value: 0.066 },
      qualifiedActions: { value: 0.084 },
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
    avgCpm: agg.avgCpm,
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
  Headline campaign-objective metrics, tracking toward campaign targets. Both are
  flight-level and framed as in-flight progress, not final outcomes. New dealer
  accounts counts trade accounts opened with Northline dealers against a 1,200
  account target; contractor consideration tracks toward the goal of 6 percent of
  in-audience contractors naming Northline on their next tool purchase.
*/
export const dealerAccounts = {
  current: 820,
  target: 1200,
};

export const contractorConsideration = {
  current: 0.041,
  target: 0.06,
};

/*
  Contractor pipeline funnel. Flight-level. The full path from impression to a
  sales-qualified contractor opportunity handed to a dealer or rep. Impressions,
  engaged contractors, and qualified actions are read straight from the full-flight
  window, so the funnel always reconciles with the KPI strip and channel table.
*/
export interface FunnelStage {
  label: string;
  sub: string;
  value: number;
}

const flightTotals = windows.flight.totals;

export const funnelStages: FunnelStage[] = [
  { label: "Impressions delivered", sub: "Total contractor audience reached", value: flightTotals.totalImpressions },
  { label: "Engaged contractors", sub: "Clicked through to site", value: flightTotals.engagedSessions },
  { label: "Content and demo interactions", sub: "Spec sheets, install guides, product demos", value: 11400 },
  { label: "Qualified contractor actions", sub: "Demo, sample, or rep requests", value: flightTotals.qualifiedActions },
  { label: "Sales-qualified contractor opportunities", sub: "Handed to dealer or rep", value: 1130 },
];

/*
  Publications. Flight-level breakdown of the Trade Publications line by title.
  Trade Publications is reported in the channel table as a single line (22,000
  spend across 500,000 impressions); this splits that buy across the category's
  core trade titles. The split sums exactly to those Trade Publications totals, so
  the parts equal the whole, and CPM is derived per title.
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
    { title: "Trade Pro Monthly", spend: 6600, impressions: 150000 },
    { title: "Contractor Quarterly", spend: 5200, impressions: 112000 },
    { title: "Jobsite Journal", spend: 4400, impressions: 110000 },
    { title: "Mechanical Trades Review", spend: 3300, impressions: 68000 },
    { title: "Field Electrician", spend: 2500, impressions: 60000 },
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
  avgCpm: (publicationsSpend / publicationsImpressions) * 1000,
};

/*
  Response. Flight-level breakdown of contractor conversion behavior. Qualified
  contractor actions are unpacked into the specific trade event types; the counts
  sum exactly to the qualified-actions total carried by the funnel and the channel
  table (4,620). The source view attributes those actions to the channels that
  drove them (Dealer and Distributor Media 1,540, Programmatic 1,010, Paid Social
  905, Paid Search and Social 1,165). Engaged contractors and content interactions
  are read from the funnel so the conversion path stays consistent.
*/
export interface ResponseEvent {
  name: string;
  count: number;
}

export const responseEvents: ResponseEvent[] = [
  { name: "Sample and demo requests", count: 1390 },
  { name: "Dealer-locator clicks", count: 1155 },
  { name: "Northline Pro signups", count: 905 },
  { name: "Spec sheet and install guide downloads", count: 740 },
  { name: "Rep contact requests", count: 430 },
];

export interface ResponseSource {
  channel: string;
  actions: number;
}

export const responseBySource: ResponseSource[] = [
  { channel: "Dealer and Distributor Media", actions: 1540 },
  { channel: "Programmatic", actions: 1010 },
  { channel: "Paid Social (jobsite content)", actions: 905 },
  { channel: "Paid Search and Social", actions: 1165 },
];

export const responseTotals = {
  engagedSessions: funnelStages[1].value,
  contentInteractions: funnelStages[2].value,
  qualifiedActions: responseEvents.reduce((s, e) => s + e.count, 0),
};
