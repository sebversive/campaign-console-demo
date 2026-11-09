import { DownloadIcon } from "./icons";

/*
  Subtle per-element export affordance. A single muted download icon that sits
  quietly in a card corner and only gains emphasis on hover (slightly darker plus
  a faint hover background). One consistent icon and treatment everywhere.

  It carries no text and never triggers the page print: each instance is wired by
  its host card to export that card's own data to a CSV download. The no-print
  class keeps it out of the printed/PDF output.
*/
export function ExportButton({
  onClick,
  label,
  className = "",
}: {
  onClick: () => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`no-print shrink-0 rounded-lg p-1.5 text-muted/45 transition-colors duration-[var(--dur-1)] hover:bg-hover hover:text-ink ${className}`}
    >
      <DownloadIcon className="shrink-0" />
    </button>
  );
}
