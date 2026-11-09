import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { printDate } from "../utils/format";
import { BuiltByLine, PreparedByName } from "./PreparedBy";

/*
  Print-only document furniture. None of this renders on screen (.print-only is
  display:none until the print media query reveals it); it exists so the printed,
  boardroom-grade PDF gets a proper masthead, per-card source captions, and a
  running footer. One client-computed date is shared through context so the header,
  footer, and every caption carry the same "as of" stamp.
*/

const PrintDateContext = createContext<string>("");

export function PrintDateProvider({ children }: { children: ReactNode }) {
  const [date, setDate] = useState("");
  useEffect(() => {
    setDate(printDate(new Date()));
  }, []);
  return (
    <PrintDateContext.Provider value={date}>{children}</PrintDateContext.Provider>
  );
}

function usePrintDate(): string {
  return useContext(PrintDateContext);
}

/* Page-one masthead: lockup left, campaign title center, date and the static
   sample-data caveat right, hairline below. */
export function PrintHeader() {
  const date = usePrintDate();
  return (
    <div className="print-only print-header">
      <span className="print-logo" aria-label="Northline Pro Tools">
        Northline
      </span>
      <span className="print-header-title">Pro Contractor Launch</span>
      <span className="print-header-meta">
        <span className="print-header-date">{date}</span>
        <span className="print-sample-pill">Sample data, for demonstration</span>
      </span>
    </div>
  );
}

/* Running footer on every printed page. */
export function PrintFooter() {
  return (
    <div className="print-only print-footer">
      <p>
        Prepared by <PreparedByName />, sample data for demonstration
      </p>
      <BuiltByLine className="print-footer-credit" />
    </div>
  );
}

/* Source caption under a chart or table card: its title and the as-of stamp. */
export function PrintCaption({ title }: { title: string }) {
  const date = usePrintDate();
  return (
    <div className="print-only print-caption">
      {title} · as of {date}
    </div>
  );
}
