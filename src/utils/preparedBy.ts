/*
  White-label "Prepared by" attribution.

  The name comes from the ?for= query parameter (?for=Vertz%20Marketing renders
  "Prepared by Vertz Marketing"). Without the parameter, or when nothing survives
  sanitizing, it falls back to the default. The value is treated as untrusted
  text: it is sanitized here and only ever written to the DOM via textContent.
*/

export const DEFAULT_PREPARER = "sebVERSIVE";
export const MAX_PREPARER_LENGTH = 40;

/*
  Keep only letters, numbers, spaces, ampersands, periods, commas, apostrophes,
  and hyphens. Typographic apostrophes are folded to a plain one first, runs of
  spaces collapse to one, and the result is trimmed and capped at 40 characters.
*/
export function sanitizePreparer(raw: string | null | undefined): string {
  if (!raw) return DEFAULT_PREPARER;
  const cleaned = raw
    .normalize("NFC")
    .replace(/[‘’]/g, "'")
    .replace(/[^\p{L}\p{N} &.,'-]/gu, "")
    .replace(/ {2,}/g, " ")
    .trim()
    .slice(0, MAX_PREPARER_LENGTH)
    .trim();
  return cleaned || DEFAULT_PREPARER;
}

/* Read and sanitize the ?for= parameter from the current URL (client only). */
export function readPreparer(): string {
  try {
    const search = globalThis.location?.search ?? "";
    return sanitizePreparer(new URLSearchParams(search).get("for"));
  } catch {
    return DEFAULT_PREPARER;
  }
}
