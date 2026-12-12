/** TEST-U-12 — F-12 parseDateRange (AC-12-02) */
import { describe, expect, it } from "vitest";
import { parseDateRange } from "../../src/domain/dateRange";

describe("TEST-U-12 parseDateRange", () => {
  it("no dates means no filter", () => {
    expect(parseDateRange(undefined, undefined)).toEqual({ ok: true, value: { from: null, to: null, start: null, end: null } });
  });
  it("uses Bangkok days, inclusive of both ends", () => {
    const r = parseDateRange("2026-11-01", "2026-11-05");
    expect(r.ok && r.value.start?.toISOString()).toBe("2026-10-31T17:00:00.000Z");
    expect(r.ok && r.value.end?.toISOString()).toBe("2026-11-05T17:00:00.000Z"); // exclusive end = 6 Nov 00:00 Bangkok
    expect(r.ok && [r.value.from, r.value.to]).toEqual(["2026-11-01", "2026-11-05"]);
  });
  it("accepts the same day and one side only", () => {
    expect(parseDateRange("2026-11-05", "2026-11-05").ok).toBe(true);
    const onlyTo = parseDateRange(undefined, "2026-11-05");
    expect(onlyTo.ok && onlyTo.value.start).toBeNull();
  });
  it.each([
    ["2026-11-1", undefined, "from"],
    ["abc", undefined, "from"],
    [undefined, "2026-02-30", "to"],
    [undefined, "", "to"],
  ])("rejects a bad date (%s, %s)", (from, to, field) => {
    const r = parseDateRange(from, to);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.details[0].field).toBe(field);
  });
  it("rejects from after to", () => {
    const r = parseDateRange("2026-11-10", "2026-11-01");
    expect(!r.ok && r.details).toEqual([{ field: "from", message: "Must be on or before to" }]);
  });
  it("allows 366 days and rejects 367", () => {
    expect(parseDateRange("2026-01-01", "2027-01-01").ok).toBe(true);
    const r = parseDateRange("2026-01-01", "2027-01-02");
    expect(!r.ok && r.details[0].field).toBe("to");
  });
});
