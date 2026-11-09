/*
  One crafted icon set. Every glyph is a lucide-style stroke icon: 1.75 stroke,
  round caps and joins, drawn on a 24 grid, and colored by currentColor so it
  always follows the text color of its context. Sizes are locked to the crafted
  scale: 15 (default UI glyphs and card-header chips), 17 (sidebar nav), 20. The
  only deliberate exception is the 10px delta chevron, which rule 5 fixes.
*/

interface IconProps {
  className?: string;
}

type IconSize = 15 | 17 | 20;

/* Shared base for the stroke set. */
function StrokeIcon({
  className,
  size = 15,
  children,
}: IconProps & { size?: IconSize; children: React.ReactNode }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function ChevronDown({ className }: IconProps) {
  return (
    <StrokeIcon className={className}>
      <path d="M6 9l6 6 6-6" />
    </StrokeIcon>
  );
}

export function Check({ className }: IconProps) {
  return (
    <StrokeIcon className={className}>
      <path d="M20 6L9 17l-5-5" />
    </StrokeIcon>
  );
}

/* Right-pointing flow arrow, for the conversion-path connectors. */
export function CloseIcon({ className }: IconProps) {
  return (
    <StrokeIcon className={className} size={17}>
      <path d="M18 6L6 18M6 6l12 12" />
    </StrokeIcon>
  );
}

export function ArrowRight({ className }: IconProps) {
  return (
    <StrokeIcon className={className}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </StrokeIcon>
  );
}

/*
  Sort indicator, a stroke chevron (previously a filled caret). Rotates to point up
  for an ascending column. Defaults to the 15px stroke set; the ledger sort
  affordance passes size 8.
*/
export function Caret({
  className,
  direction = "down",
  size = 15,
}: IconProps & { direction?: "up" | "down"; size?: number }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ transform: direction === "up" ? "rotate(180deg)" : undefined }}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

/* Four-point spark for the Analysis trigger. */
export function Spark({ className }: IconProps) {
  return (
    <StrokeIcon className={className}>
      <path d="M12 4C12.3 8.7 15.3 11.7 20 12C15.3 12.3 12.3 15.3 12 20C11.7 15.3 8.7 12.3 4 12C8.7 11.7 11.7 8.7 12 4Z" />
    </StrokeIcon>
  );
}

/* Download tray for the export affordances. */
export function DownloadIcon({ className }: IconProps) {
  return (
    <StrokeIcon className={className}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="M7 10l5 5 5-5" />
      <path d="M12 15V3" />
    </StrokeIcon>
  );
}

/*
  Delta direction chevrons. Rule 5: 10px, 2px stroke, currentColor so the KPI
  delta chip's good / accent color flows through. Custom size outside the locked
  scale, by design.
*/
export function DeltaUp({ className }: IconProps) {
  return (
    <svg
      className={className}
      width="10"
      height="10"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3.5 9L7 5.5 10.5 9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DeltaDown({ className }: IconProps) {
  return (
    <svg
      className={className}
      width="10"
      height="10"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3.5 5.5L7 9 10.5 5.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* Sidebar nav line icons, 17px. Same stroke set, larger locked size. */
export function OverviewIcon({ className }: IconProps) {
  return (
    <StrokeIcon className={className} size={17}>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </StrokeIcon>
  );
}

export function ChannelsIcon({ className }: IconProps) {
  return (
    <StrokeIcon className={className} size={17}>
      <line x1="6" y1="20" x2="6" y2="12" />
      <line x1="12" y1="20" x2="12" y2="6" />
      <line x1="18" y1="20" x2="18" y2="14" />
    </StrokeIcon>
  );
}

export function PublicationsIcon({ className }: IconProps) {
  return (
    <StrokeIcon className={className} size={17}>
      <path d="M6 3h9l3 3v15H6z" />
      <path d="M9 9h6M9 13h6M9 17h4" />
    </StrokeIcon>
  );
}

export function ResponseIcon({ className }: IconProps) {
  return (
    <StrokeIcon className={className} size={17}>
      <path d="M3 12h4l2 6 4-12 2 6h6" />
    </StrokeIcon>
  );
}

export function RadarIcon({ className }: IconProps) {
  return (
    <StrokeIcon className={className} size={17}>
      <path d="M12 3l8 6-3 9H7L4 9z" />
      <path d="M12 8l3.5 2.6-1.3 4.2h-4.4L8.5 10.6z" />
    </StrokeIcon>
  );
}

export function FlowIcon({ className }: IconProps) {
  return (
    <StrokeIcon className={className} size={17}>
      <rect x="3" y="4" width="4" height="16" rx="1" />
      <rect x="17" y="9" width="4" height="11" rx="1" />
      <path d="M7 8h7M7 16h7" />
    </StrokeIcon>
  );
}

export function GaugeIcon({ className }: IconProps) {
  return (
    <StrokeIcon className={className} size={17}>
      <path d="M4 16a8 8 0 0 1 16 0" />
      <path d="M12 16l4-4" />
    </StrokeIcon>
  );
}

export function GridIcon({ className }: IconProps) {
  return (
    <StrokeIcon className={className} size={17}>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 3v18M15 3v18M3 9h18M3 15h18" />
    </StrokeIcon>
  );
}

export function TreemapIcon({ className }: IconProps) {
  return (
    <StrokeIcon className={className} size={17}>
      <rect x="3" y="3" width="12" height="12" rx="1" />
      <rect x="15" y="3" width="6" height="7" rx="1" />
      <rect x="15" y="10" width="6" height="5" rx="1" />
      <rect x="3" y="15" width="18" height="6" rx="1" />
    </StrokeIcon>
  );
}
