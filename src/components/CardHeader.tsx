import { ExportButton } from "./ExportButton";

/*
  Header for the visualization showcase cards: a title and one-line subtitle on the
  left, and a small muted "best for" tag on the right so a stakeholder can choose a
  chart by purpose at a glance. An optional Icon renders in a 26px rounded-square
  chip beside the title (the crafted card-header icon treatment). When an onExport
  handler is passed, a subtle export icon downloads that card's data as CSV.
*/
export function CardHeader({
  title,
  subtitle,
  bestFor,
  onExport,
  exportLabel,
  Icon,
}: {
  title: string;
  subtitle: string;
  bestFor: string;
  onExport?: () => void;
  exportLabel?: string;
  Icon?: (props: { className?: string }) => React.JSX.Element;
}) {
  // Rule 8: hang a leading quotation mark into the margin so the first letter
  // stays flush with the block beneath.
  const hangsQuote = /^["'“‘]/.test(title);
  return (
    <div className="card-header card-head flex items-start justify-between gap-4 px-6 pt-6 pb-4">
      <div className="flex items-start gap-3">
        {Icon ? (
          <span className="mt-0.5 inline-flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[8px] border border-line-0 bg-surface-2 text-muted">
            <Icon />
          </span>
        ) : null}
        <div>
          <h3 className={`u-card-title${hangsQuote ? " u-hang-quote" : ""}`}>{title}</h3>
          <p className="u-body mt-1">{subtitle}</p>
        </div>
      </div>
      <div className="card-header-aside flex shrink-0 items-center gap-2">
        <span className="card-header-tag u-eyebrow rounded-full bg-surface-2 px-3 py-1 ring-1 ring-inset ring-line-1">
          best for: {bestFor}
        </span>
        {onExport ? (
          <ExportButton
            onClick={onExport}
            label={exportLabel ?? `Export ${title} as CSV`}
          />
        ) : null}
      </div>
    </div>
  );
}
