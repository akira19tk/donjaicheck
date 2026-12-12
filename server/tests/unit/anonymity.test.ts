/** TEST-U-11 — F-11 anonymous mode rules (BR-10) */
import { describe, expect, it } from "vitest";
import { ANONYMOUS_MIN_RESPONSES, canShowResults, anonymousTimestamp } from "../../src/domain/anonymity";

describe("TEST-U-11 canShowResults (AC-11-03)", () => {
  it("uses a threshold of 3 responses", () => {
    expect(ANONYMOUS_MIN_RESPONSES).toBe(3);
  });
  it.each([
    [true, 0, false],
    [true, 2, false],
    [true, 3, true],
    [true, 10, true],
    [false, 0, true],
    [false, 2, true],
    [false, 3, true],
  ])("anonymous=%s, responses=%i -> %s", (anonymous, count, expected) => {
    expect(canShowResults(anonymous, count)).toBe(expected);
  });
});

describe("TEST-U-11 anonymousTimestamp (AC-11-02)", () => {
  it("drops seconds and milliseconds so stored times cannot be matched to a login or participation row", () => {
    const t = anonymousTimestamp(new Date("2026-12-12T04:21:37.845Z"));
    expect(t.toISOString()).toBe("2026-12-12T04:21:00.000Z");
  });
});
