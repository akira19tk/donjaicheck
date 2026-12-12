/**
 * Pure anonymous-mode rules — F-11 (FR-17, BR-10, NFR-08). Unit-tested in tests/unit/anonymity.test.ts (TEST-U-11).
 */

/** BR-10: an anonymous survey's results appear only from this many responses, so one answer cannot be traced. */
export const ANONYMOUS_MIN_RESPONSES = 3;

/** BR-10: identified surveys always show results; anonymous ones only from ANONYMOUS_MIN_RESPONSES. */
export function canShowResults(anonymous: boolean, responseCount: number): boolean {
  return !anonymous || responseCount >= ANONYMOUS_MIN_RESPONSES;
}

/** Stored submission time of an anonymous response: cut to the minute (contract F-11, Data). */
export function anonymousTimestamp(now: Date): Date {
  const t = new Date(now);
  t.setUTCSeconds(0, 0);
  return t;
}

/** Fisher–Yates shuffle (text answers of an anonymous survey are not returned in submission order). */
export function shuffled<T>(items: T[], random: () => number = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
