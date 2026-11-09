/*
  The single formatting authority. Every number, currency, percentage, delta, and
  timestamp shown anywhere in the dashboard is produced here, so the "$", the
  thousands grouping, the abbreviation thresholds, and the rounding rules live in
  exactly one place. No component may format a number itself; nothing outside this
  file uses toLocaleString or concatenates a "$".

  Thin space ( ) groups exact money; a comma groups the sub-abbreviation part
  of compact counts. Abbreviations never carry two decimals: one decimal appears
  only when dropping it would change the value read.
*/

const THIN = " ";

/* Group an integer's digit string with a separator, without toLocaleString. */
function group(intStr: string, sep: string): string {
  return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

/* One decimal, with a trailing ".0" stripped (1.28 -> "1.3", 452 -> "452"). */
function oneDecimal(x: number): string {
  const r = Math.round(x * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

/**
 * Rule 1. Exact money with thin-space thousands grouping. No cents at or above
 * $1,000 (99500 -> "$99 500"); cents below (22.28 -> "$22.28").
 */
export function money(n: number): string {
  const neg = n < 0;
  const abs = Math.abs(n);
  const body =
    abs >= 1000
      ? `$${group(String(Math.round(abs)), THIN)}`
      : `$${abs.toFixed(2)}`;
  return neg ? `−${body}` : body;
}

/**
 * Money in compact form for KPIs, tables, and axis labels ($1.28M, $452K, $33K).
 * K at a thousand, M at a million; below a thousand it falls back to exact money.
 */
export function moneyCompact(n: number): string {
  const neg = n < 0;
  const abs = Math.abs(n);
  let body: string;
  if (abs >= 1_000_000) body = `$${oneDecimal(abs / 1_000_000)}M`;
  else if (abs >= 1_000) body = `$${oneDecimal(abs / 1_000)}K`;
  else body = money(abs);
  return neg ? `−${body}` : body;
}

/**
 * Rule 2. Compact count: 1.28M / 452K / 5,220 style. Millions and hundreds of
 * thousands abbreviate with at most one decimal; smaller counts stay comma
 * grouped so five-figure values keep their precision.
 */
export function compact(n: number): string {
  const neg = n < 0;
  const abs = Math.abs(n);
  let body: string;
  if (abs >= 1_000_000) body = `${oneDecimal(abs / 1_000_000)}M`;
  else if (abs >= 10_000) body = `${oneDecimal(abs / 1_000)}K`;
  else body = group(String(Math.round(abs)), ",");
  return neg ? `−${body}` : body;
}

/**
 * Rule 3. Percentage from a fraction, one decimal max, trailing ".0" stripped
 * (0.34 -> "34%", 0.082 -> "8.2%"). The optional second argument is accepted for
 * call-site compatibility but ignored; the one-decimal rule always governs.
 */
export function pct(fraction: number, _legacyPrecision?: number): string {
  const v = Math.round(fraction * 1000) / 10;
  return `${Number.isInteger(v) ? String(v) : v.toFixed(1)}%`;
}

/**
 * Rule 4. Signed delta from a fraction, always signed with + or a true minus,
 * always one decimal (0.082 -> "+8.2%", -0.031 -> "−3.1%"). The direction
 * arrow and its --good / --accent color are rendered by the delta chip, not here.
 */
export function delta(fraction: number): string {
  const v = fraction * 100;
  const sign = v > 0 ? "+" : v < 0 ? "−" : "";
  return `${sign}${Math.abs(v).toFixed(1)}%`;
}

/** Long date for the printed header and card captions ("July 9, 2026"). */
export function printDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

/** Rule 5. Timestamp for the last-updated stamp ("Jul 7, 3:24 PM"). */
export function asOf(date: Date): string {
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

/** Abbreviated date for trend-chart axis ticks ("2026-06-17" -> "Jun 17"). */
export function dateShort(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

/** Placeholder shown for metrics that do not apply to a given channel. */
export const NA = "n/a";
