import { memo, useEffect, useRef } from "react";
import { DEFAULT_PREPARER, readPreparer } from "../utils/preparedBy";

/*
  The preparer's name. The static HTML carries the default so the page reads
  correctly before (or without) JavaScript; after mount the sanitized ?for= value
  is written with textContent, never innerHTML. Memoized with no changing props,
  so React never re-renders over the written text.
*/
export const PreparedByName = memo(function PreparedByName({
  className,
}: {
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.textContent = readPreparer();
  }, []);

  return (
    <span ref={ref} data-prepared-by="" className={className}>
      {DEFAULT_PREPARER}
    </span>
  );
});

export const BUILT_BY_URL = "https://sebversive.com";

/* "Built white-label by sebVERSIVE" credit line, linking out. */
export function BuiltByLine({ className = "" }: { className?: string }) {
  return (
    <p className={className}>
      Built white-label by{" "}
      <a href={BUILT_BY_URL} target="_blank" rel="noopener">
        sebVERSIVE
      </a>
    </p>
  );
}
