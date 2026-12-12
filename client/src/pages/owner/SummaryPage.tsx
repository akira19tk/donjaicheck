import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { apiFetch, ApiError } from "../../api";
import { EmptyState, ErrorBanner, Loading, StatusBadge } from "../../components/ui";
import type { QuestionType, SurveyStatus } from "../../types";

/** F-10: downloads the CSV export through the session cookie and saves it with the server's file name. */
export function DownloadCsvButton({ surveyId }: { surveyId: number }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const download = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/owner/surveys/${surveyId}/export.csv`, { credentials: "include" });
      if (!res.ok) throw new Error(res.status === 404 ? "Survey not found." : "Download failed. Please try again.");
      const blob = await res.blob();
      const name = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? `survey-${surveyId}.csv`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Download failed.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button className="btn" onClick={download} disabled={busy}>
        {busy ? "Preparing…" : "Download CSV"}
      </button>
      {error && <span className="field-error">{error}</span>}
    </>
  );
}

interface QuestionSummary {
  questionId: number;
  position: number;
  text: string;
  type: QuestionType;
  answered: number;
  average?: number | null;
  distribution?: Record<string, number>;
  options?: { optionId: number; label: string; count: number }[];
  texts?: string[];
}

interface Summary {
  survey: { id: number; title: string; status: SurveyStatus; anonymous?: boolean };
  responseCount: number;
  /** F-11: true while an anonymous survey has fewer than minResponses responses */
  hidden?: boolean;
  /** F-12: echoed date filter (Bangkok dates), null when not filtered */
  range?: { from: string | null; to: string | null } | null;
  minResponses?: number;
  questions?: QuestionSummary[];
}

function Bar({ label, count, total }: { label: string; count: number; total: number }) {
  const pct = total ? Math.round((count / total) * 100) : 0;
  return (
    <div className="bar-row">
      <span>{label}</span>
      <div className="bar" role="img" aria-label={`${label}: ${count}`}>
        <div style={{ width: `${pct}%` }} />
      </div>
      <span className="meta">
        {count} ({pct}%)
      </span>
    </div>
  );
}

const dayLabel = (d: string) =>
  new Date(`${d}T00:00:00+07:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok" });

/** F-12: "12 responses between 1 Nov 2026 and 15 Nov 2026" */
export function rangeLine(count: number, range: { from: string | null; to: string | null } | null) {
  const n = `${count} response${count === 1 ? "" : "s"}`;
  if (!range || (!range.from && !range.to)) return `${n} in total`;
  if (range.from && range.to) return `${n} between ${dayLabel(range.from)} and ${dayLabel(range.to)}`;
  return range.from ? `${n} from ${dayLabel(range.from)}` : `${n} up to ${dayLabel(range.to!)}`;
}

/** FR-12 / F-06 / F-12: aggregate results of an own survey, optionally for a date range. */
export function SummaryPage() {
  const { id } = useParams();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);
  // F-12: date filter (inputs) and the filter currently applied
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [applied, setApplied] = useState({ from: "", to: "" });
  const [filterError, setFilterError] = useState<string | null>(null);

  useEffect(() => {
    const q = new URLSearchParams();
    if (applied.from) q.set("from", applied.from);
    if (applied.to) q.set("to", applied.to);
    const qs = q.toString();
    apiFetch<Summary>(`/api/owner/surveys/${id}/summary${qs ? `?${qs}` : ""}`)
      .then((s) => {
        setSummary(s);
        setFilterError(null);
      })
      .catch((e: Error) => {
        if (e instanceof ApiError && e.status === 400) setFilterError(e.details.map((d) => `${d.field}: ${d.message}`).join("; ") || e.message);
        else setError(e instanceof ApiError && e.status === 404 ? "Survey not found." : e.message);
      });
  }, [id, applied]);

  const applyFilter = (e: FormEvent) => {
    e.preventDefault();
    setApplied({ from, to });
  };
  const clearFilter = () => {
    setFrom("");
    setTo("");
    setApplied({ from: "", to: "" });
  };

  if (!summary) return error ? <ErrorBanner message={error} /> : <Loading />;

  return (
    <section>
      <div className="page-head">
        <div>
          <h1>Summary: {summary.survey.title}</h1>
          <div className="meta">
            <StatusBadge status={summary.survey.status} />
          </div>
        </div>
        <div className="actions">
          {!summary.hidden && <DownloadCsvButton surveyId={summary.survey.id} />}
          <Link className="btn" to={`/owner/surveys/${summary.survey.id}`}>
            Survey details
          </Link>
        </div>
      </div>
      <form className="card filter-row" style={{ marginBottom: "1rem" }} onSubmit={applyFilter} aria-label="Date filter">
        <label className="field">
          <span>From</span>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label className="field">
          <span>To</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <div className="actions">
          <button className="btn btn-primary" type="submit">
            Apply
          </button>
          {(applied.from || applied.to) && (
            <button className="btn" type="button" onClick={clearFilter}>
              Clear
            </button>
          )}
        </div>
        {filterError && <small className="field-error" role="alert">{filterError}</small>}
      </form>
      <div className="card" style={{ marginBottom: "1rem" }}>
        <div className="muted">Responses</div>
        <div className="stat" data-testid="response-count">
          {summary.responseCount}
        </div>
        <div className="meta" data-testid="range-line">
          {rangeLine(summary.responseCount, summary.range ?? null)}
        </div>
      </div>
      {summary.survey.anonymous && <p className="identified-note">Anonymous survey: no customer names are stored or shown.</p>}
      {summary.hidden ? (
        <EmptyState title={`Results appear after ${summary.minResponses ?? 3} responses`}>
          This survey is anonymous, so results stay hidden until enough customers have answered that no single answer can be traced.
        </EmptyState>
      ) : summary.responseCount === 0 ? (
        <EmptyState title="No responses yet">Results appear here as soon as customers answer.</EmptyState>
      ) : (
        <div className="list">
          {(summary.questions ?? []).map((q) => (
            <div className="card" key={q.questionId}>
              <h3 style={{ marginTop: 0 }}>
                {q.position}. {q.text}
              </h3>
              <div className="meta" style={{ marginBottom: "0.5rem" }}>
                {q.answered} answer{q.answered === 1 ? "" : "s"}
                {q.type === "RATING" && q.average !== null && q.average !== undefined && (
                  <>
                    {" · average "}
                    <strong>{q.average.toFixed(2)}</strong> / 5
                  </>
                )}
              </div>
              {q.type === "RATING" &&
                q.distribution &&
                ["5", "4", "3", "2", "1"].map((k) => <Bar key={k} label={`${k} ★`} count={q.distribution![k]} total={q.answered} />)}
              {(q.type === "SINGLE_CHOICE" || q.type === "MULTIPLE_CHOICE") &&
                q.options?.map((o) => <Bar key={o.optionId} label={o.label} count={o.count} total={q.answered} />)}
              {q.type === "MULTIPLE_CHOICE" && <small className="muted">Respondents could pick several options, so percentages can add up to more than 100%.</small>}
              {q.type === "TEXT" &&
                (q.texts && q.texts.length ? (
                  <ul className="texts">
                    {q.texts.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted">No comments.</p>
                ))}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
