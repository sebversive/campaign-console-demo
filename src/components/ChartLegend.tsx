/*
  Interactive filter-chip legend, shared by every multi-series chart in place of
  the ECharts default legend. Each chip is a real button: click or Enter toggles
  its series (the parent mirrors the toggle to ECharts via legendSelect), and hover
  or keyboard focus highlights that series while the rest dim. The keyboard focus
  ring is the global :focus-visible outline.

  The component is presentational: it holds no chart reference. The parent owns the
  off-set and the dispatch calls, so the same chips drive a line chart or a radar
  with the correct per-chart action payloads.
*/

interface LegendItem {
  name: string;
  color: string;
}

interface ChartLegendProps {
  items: LegendItem[];
  /* Names currently toggled off. */
  off: Set<string>;
  onToggle: (name: string) => void;
  onHover: (name: string) => void;
  onLeave: () => void;
  ariaLabel?: string;
  className?: string;
}

export function ChartLegend({
  items,
  off,
  onToggle,
  onHover,
  onLeave,
  ariaLabel,
  className = "",
}: ChartLegendProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`flex flex-wrap items-center gap-2 ${className}`}
    >
      {items.map((it) => {
        const isOff = off.has(it.name);
        return (
          <button
            key={it.name}
            type="button"
            aria-pressed={!isOff}
            onClick={() => onToggle(it.name)}
            // Highlighting an off series would be noise, so only live chips do it.
            onMouseEnter={() => !isOff && onHover(it.name)}
            onMouseLeave={onLeave}
            onFocus={() => !isOff && onHover(it.name)}
            onBlur={onLeave}
            className="inline-flex items-center gap-2 rounded-full border border-line-0 px-[10px] py-1 text-xs text-muted transition-opacity duration-[var(--dur-1)]"
            style={{ opacity: isOff ? 0.35 : 1 }}
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{
                background: it.color,
                // Off chips desaturate the dot so color stops reading as "active".
                filter: isOff ? "grayscale(1)" : "none",
              }}
              aria-hidden="true"
            />
            {it.name}
          </button>
        );
      })}
    </div>
  );
}
