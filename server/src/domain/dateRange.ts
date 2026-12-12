/**
 * Pure date-range rule — F-12 (FR-18, AC-12-02). Unit-tested in tests/unit/dateRange.test.ts (TEST-U-12).
 * Dates are Asia/Bangkok calendar days (UTC+7, no daylight saving); both ends are inclusive.
 */
import type { FieldError } from "../lib/errors";

export const MAX_RANGE_DAYS = 366;
const BANGKOK_OFFSET_MS = 7 * 3600_000;
const DAY_MS = 24 * 3600_000;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export interface DateRange {
  from: string | null;
  to: string | null;
  /** first instant included (00:00 Bangkok of `from`) */
  start: Date | null;
  /** first instant excluded (00:00 Bangkok of the day after `to`) */
  end: Date | null;
}

/** 00:00 of a YYYY-MM-DD day in Bangkok, or null if the text is not a real date. */
function bangkokMidnight(text: string): Date | null {
  const m = DATE.exec(text);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const utc = Date.UTC(y, mo - 1, d);
  const check = new Date(utc);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) return null;
  return new Date(utc - BANGKOK_OFFSET_MS);
}

export function parseDateRange(from: unknown, to: unknown): { ok: true; value: DateRange } | { ok: false; details: FieldError[] } {
  const details: FieldError[] = [];
  const read = (raw: unknown, field: "from" | "to") => {
    if (raw === undefined) return { text: null, at: null };
    const at = typeof raw === "string" ? bangkokMidnight(raw) : null;
    if (!at) details.push({ field, message: "Must be a date in the form YYYY-MM-DD" });
    return { text: at ? (raw as string) : null, at };
  };
  const f = read(from, "from");
  const t = read(to, "to");
  if (details.length) return { ok: false, details };

  if (f.at && t.at) {
    if (f.at.getTime() > t.at.getTime()) return { ok: false, details: [{ field: "from", message: "Must be on or before to" }] };
    const days = Math.round((t.at.getTime() - f.at.getTime()) / DAY_MS) + 1;
    if (days > MAX_RANGE_DAYS) return { ok: false, details: [{ field: "to", message: `The range can be at most ${MAX_RANGE_DAYS} days` }] };
  }
  return {
    ok: true,
    value: { from: f.text, to: t.text, start: f.at, end: t.at ? new Date(t.at.getTime() + DAY_MS) : null },
  };
}
