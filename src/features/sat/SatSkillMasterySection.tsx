import { useCallback, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown, ChevronUp, Target } from "lucide-react";
import { Button, Card, Tag } from "@/components/ui";
import type { Subject } from "@/curriculum/types";
import {
  getLatestDiagnosticAttempt,
  getSatSkillMastery,
  type SatSkillMasteryRow,
  type SkillTrendPoint,
} from "@/lib/satSkillMastery";
import { ROUTES } from "@/app/navigation";

const SECTION_LABEL: Record<SatSkillMasteryRow["section"], string> = {
  math: "Math",
  rw: "R&W",
  general: "General",
};

const MASTERY_ROW_GRID =
  "md:grid md:grid-cols-[2.5rem_minmax(0,1fr)_3.5rem_6rem_4rem] md:items-center md:gap-3";

const ROW_FOCUS_CLASS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-panel)]";

function diagnosticTone(pct: number): "success" | "warning" | "danger" {
  if (pct >= 70) return "success";
  if (pct >= 40) return "warning";
  return "danger";
}

function SkillTrendSparkline({ points }: { points: SkillTrendPoint[] }) {
  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (points.length < 2 || reducedMotion) {
    return <span className="hidden md:block md:w-14" aria-hidden />;
  }

  const width = 56;
  const height = 20;
  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const coords = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * width;
      const y = height - ((v - min) / range) * (height - 4) - 2;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="hidden shrink-0 text-[var(--accent)] md:block"
      role="img"
      aria-label={`Weakness trend, ${points.length} points`}
    >
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords}
      />
    </svg>
  );
}

function SkillSignals({ row }: { row: SatSkillMasteryRow }) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-1.5 md:contents">
      <div className="flex flex-wrap items-center justify-end gap-1.5 md:col-start-4 md:justify-end">
        {row.mistakeCount > 0 ? (
          <Tag tone="warning" size="sm" mono>
            {row.mistakeCount} missed
          </Tag>
        ) : null}
        {row.diagnostic ? (
          <Tag
            tone={diagnosticTone(row.diagnostic.pct)}
            size="sm"
            mono
            title={`${row.diagnostic.correct}/${row.diagnostic.total} on diagnostic`}
          >
            diag {row.diagnostic.pct}%
          </Tag>
        ) : null}
        {row.drill?.due ? (
          <Tag tone="accent" size="sm" mono>
            due
          </Tag>
        ) : null}
        {row.questionCount > 0 && row.questionCount < 5 ? (
          <span
            className="font-mono text-[11px] text-[var(--text-subtle)]"
            title="Few practice questions for this skill"
          >
            {row.questionCount} Q{row.questionCount === 1 ? "" : "s"}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function SkillAction({ row }: { row: SatSkillMasteryRow }) {
  if (row.mistakeCount > 0) {
    return (
      <Link
        to={`${ROUTES.satDrill}?skill=${row.skillId}`}
        className={`md:justify-self-end ${ROW_FOCUS_CLASS}`}
        tabIndex={-1}
      >
        <Button variant="secondary" size="sm" tabIndex={-1}>
          Drill
        </Button>
      </Link>
    );
  }
  if (row.questionCount > 0) {
    return (
      <span
        className="font-mono text-[11px] text-[var(--text-subtle)] md:justify-self-end md:text-right"
        title="Log a mistake to prioritize this skill"
      >
        log a miss
      </span>
    );
  }
  return (
    <span
      className="font-mono text-[11px] text-[var(--text-subtle)] md:justify-self-end md:text-right"
      title="No practice questions for this skill yet"
    >
      needs questions
    </span>
  );
}

function SkillRow({
  row,
  rowRef,
}: {
  row: SatSkillMasteryRow;
  rowRef: (el: HTMLLIElement | null) => void;
}) {
  return (
    <li
      ref={rowRef}
      role="listitem"
      tabIndex={0}
      className={`rounded-[var(--radius)] border border-[var(--rule)] bg-[var(--bg-panel)] px-3 py-2 ${MASTERY_ROW_GRID} ${ROW_FOCUS_CLASS}`}
    >
      <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-subtle)] md:col-start-1">
        {SECTION_LABEL[row.section]}
      </span>
      <span className="min-w-0 truncate text-sm font-medium text-[var(--text-heading)] md:col-start-2">
        {row.label}
      </span>
      <div className="md:col-start-3">
        <SkillTrendSparkline points={row.trend} />
      </div>
      <SkillSignals row={row} />
      <div className="mt-1.5 md:col-start-5 md:mt-0">
        <SkillAction row={row} />
      </div>
    </li>
  );
}

function isFocusInsideList(listEl: HTMLUListElement | null): boolean {
  if (!listEl || typeof document === "undefined") return false;
  const active = document.activeElement;
  return Boolean(active && listEl.contains(active));
}

/** Per-skill "where am I weak / what do I attack" view for the SAT hub. */
export function SatSkillMasterySection({
  subject,
  storage,
  sectionHeadingRef,
}: {
  subject: Subject;
  storage?: Storage;
  sectionHeadingRef?: RefObject<HTMLParagraphElement | null>;
}) {
  const [showAll, setShowAll] = useState(false);
  const rowRefs = useRef<(HTMLLIElement | null)[]>([]);
  const listRef = useRef<HTMLUListElement>(null);
  const rows = useMemo(() => getSatSkillMastery([subject], storage), [subject, storage]);
  const tracked = rows.filter((r) => r.hasSignal);
  const diagMeta = useMemo(() => getLatestDiagnosticAttempt(storage), [storage]);
  const diagSubtitle =
    diagMeta?.source === "retest"
      ? "Per-skill % from your latest Draft 3 retest."
      : diagMeta?.source === "baseline"
        ? "Per-skill % from your Draft 1 baseline."
        : null;

  const focusRow = useCallback((index: number) => {
    rowRefs.current[index]?.focus();
  }, []);

  const handleListKeyDown = useCallback(
    (event: KeyboardEvent<HTMLUListElement>) => {
      if (!isFocusInsideList(listRef.current) || tracked.length === 0) return;

      const activeIndex = rowRefs.current.findIndex((el) => el === document.activeElement);
      if (activeIndex < 0 && event.key !== "Tab") return;

      if (event.key === "ArrowDown") {
        event.preventDefault();
        focusRow(activeIndex < 0 ? 0 : Math.min(activeIndex + 1, tracked.length - 1));
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        focusRow(activeIndex < 0 ? tracked.length - 1 : Math.max(activeIndex - 1, 0));
      } else if (event.key === "Home") {
        event.preventDefault();
        focusRow(0);
      } else if (event.key === "End") {
        event.preventDefault();
        focusRow(tracked.length - 1);
      } else if (event.key === "Escape") {
        event.preventDefault();
        (document.activeElement as HTMLElement | null)?.blur();
        sectionHeadingRef?.current?.focus();
      }
    },
    [focusRow, sectionHeadingRef, tracked.length],
  );

  return (
    <Card variant="default" density="normal" className="min-w-0 space-y-4">
      {tracked.length === 0 ? (
        <div className="space-y-3">
          <p className="text-sm text-[var(--text-muted)]">
            Log mistakes or take a diagnostic and your weak skills surface here, ranked by what to
            attack first.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link to={ROUTES.satMistakes}>
              <Button variant="secondary" size="sm">
                Log a mistake
              </Button>
            </Link>
            <Link to={ROUTES.satPretest}>
              <Button variant="secondary" size="sm">
                Take a diagnostic
              </Button>
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-[var(--text-muted)]">
              {diagSubtitle ??
                "Ranked weakest-first from your mistakes, diagnostic, and drills."}
            </p>
            <Link to={ROUTES.satDrill}>
              <Button variant="secondary" size="sm">
                <Target size={14} aria-hidden />
                Drill weakest
              </Button>
            </Link>
          </div>
          <div
            className="hidden px-3 font-mono text-[10px] uppercase tracking-wider text-[var(--text-subtle)] md:grid md:grid-cols-[2.5rem_minmax(0,1fr)_3.5rem_6rem_4rem] md:gap-3"
            aria-hidden
          >
            <span>Sec</span>
            <span>Skill</span>
            <span>Trend</span>
            <span className="text-right">Signals</span>
            <span className="text-right">Action</span>
          </div>
          <ul
            ref={listRef}
            role="list"
            aria-label="Skill mastery"
            className="space-y-2"
            onKeyDown={handleListKeyDown}
          >
            {tracked.map((row, index) => (
              <SkillRow
                key={row.skillId}
                row={row}
                rowRef={(el) => {
                  rowRefs.current[index] = el;
                }}
              />
            ))}
          </ul>
        </>
      )}

      <div className="border-t border-[var(--rule)] pt-3">
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          aria-expanded={showAll}
          aria-controls="sat-skill-coverage"
          className="flex w-full items-center justify-between gap-2 text-left font-mono text-[11px] text-[var(--text-muted)] hover:text-[var(--accent)]"
        >
          <span>All skills &amp; practice coverage</span>
          {showAll ? (
            <ChevronUp size={14} aria-hidden />
          ) : (
            <ChevronDown size={14} aria-hidden />
          )}
        </button>
        {showAll ? (
          <div id="sat-skill-coverage" className="mt-3 grid gap-4 sm:grid-cols-2">
            {(["math", "rw"] as const).map((section) => (
              <div key={section}>
                <p className="eyebrow-mono">{SECTION_LABEL[section]}</p>
                <ul className="mt-1.5 space-y-1">
                  {rows
                    .filter((r) => r.section === section)
                    .map((r) => (
                      <li
                        key={r.skillId}
                        className="flex items-center justify-between gap-2 text-sm text-[var(--text)]"
                      >
                        <span className="min-w-0 truncate">{r.label}</span>
                        <span
                          className={`shrink-0 font-mono text-[11px] ${r.questionCount < 5 ? "text-[var(--warning-fg)]" : "text-[var(--text-subtle)]"}`}
                        >
                          {r.questionCount} Q{r.questionCount === 1 ? "" : "s"}
                        </span>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <Link
        to={ROUTES.satMistakes}
        className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
      >
        Log a new mistake
        <ArrowRight size={13} aria-hidden />
      </Link>
    </Card>
  );
}
