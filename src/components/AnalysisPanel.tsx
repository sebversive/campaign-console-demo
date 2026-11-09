import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Spark } from "./icons";

/*
  Quiet, built-in analysis disclosure. A small spark-and-label trigger sits on a
  hairline-bordered strip at the bottom of a card; clicking it expands a panel
  with a short written read. On open it holds a brief generating micro-state (a
  few pulsing dots) before fading the text in, so the reveal feels freshly
  produced. Each instance owns its open state; this is flight-level content and
  does not respond to the date-range window.

  The prose is fixed copy passed in by the caller. This component only handles
  the disclosure behavior and presentation.
*/

const EASE = [0.22, 1, 0.36, 1] as const;

interface AnalysisPanelProps {
  content: string | string[];
  label?: string;
}

/* Three muted dots, the brief "generating" micro-state. */
function GeneratingDots() {
  return (
    <div className="flex items-center gap-1" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-muted"
          animate={{ opacity: [0.25, 1, 0.25] }}
          transition={{
            duration: 0.9,
            repeat: Infinity,
            ease: "easeInOut",
            delay: i * 0.15,
          }}
        />
      ))}
    </div>
  );
}

export function AnalysisPanel({ content, label = "Analysis" }: AnalysisPanelProps) {
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const paragraphs = Array.isArray(content) ? content : [content];

  // On open, hold the generating micro-state briefly, then reveal the text.
  useEffect(() => {
    if (!open) {
      setReady(false);
      return;
    }
    const timer = setTimeout(() => setReady(true), 450);
    return () => clearTimeout(timer);
  }, [open]);

  return (
    <div className="card-foot">
      <div className="px-6 py-3">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="no-print -mx-2 inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium text-muted transition-colors duration-[var(--dur-1)] hover:bg-hover"
        >
          <Spark className="shrink-0" />
          {label}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            key="panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: EASE }}
            className="overflow-hidden"
          >
            {/* The text is always in the DOM so the panel animates to its final
                height once; it fades in after the generating dots clear, and the
                dots overlay the reserved space until then. */}
            <div className="relative px-6 pb-6">
              <motion.div
                initial={false}
                animate={{ opacity: ready ? 1 : 0 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="max-w-2xl space-y-3"
                aria-hidden={!ready}
              >
                {paragraphs.map((paragraph, i) => (
                  <p key={i} className="u-body font-normal">
                    {paragraph}
                  </p>
                ))}
                <p className="u-caption pt-1 font-medium text-muted">
                  AI-generated insight
                </p>
              </motion.div>

              {!ready ? (
                <div className="absolute left-6 top-0">
                  <GeneratingDots />
                </div>
              ) : null}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
