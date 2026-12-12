# Donjaicheck — Requirements Traceability

Version 3.0 (Final Delivery, 12 Dec 2026). One matrix for the whole baseline: requirement → feature → sprint → acceptance criteria or target → planned tests → actual test file or measurement → result → version.
Test paths are under `server/tests/api/` unless shown otherwise. **Automated results** come from the run on tested commit `ecdb996` (staging; identical tree to the release merge `f0ccdde`, tag `sprint-3`): server 248/248, client 22/22, E2E 6/6, deploy-script tests 7/7, 0 skipped. **Deployed** IDs (A-01…A-20) are `deploy/acceptance_evidence.py` checks run on revision `donjaicheck-00010-q7v` on 12 Dec 2026 12:13 (20/20 PASS). Nothing is marked PASS without a run.

| Requirement | Feature | Sprint | AC / target | Planned tests (STS) | Actual test file or measurement | Result | Version |
|---|---|---|---|---|---|---|---|
| FR-01 | F-01 | 1 | AC-01-01…03 | TEST-01-01…03 | server/tests/api/f01-auth.test.ts | PASS | `sprint-3` f0ccdde |
| FR-02 | F-01 | 1 | AC-01-04 | TEST-01-04 | f01-auth.test.ts | PASS | `sprint-3` f0ccdde |
| FR-03 | F-01 | 1 | AC-01-05 | TEST-01-05 | f01-auth.test.ts | PASS | `sprint-3` f0ccdde |
| FR-04 | F-03 | 1 | AC-03-01, AC-03-02 | TEST-03-01…03, E2E-01 | f03-authoring.test.ts, e2e/journey.spec.ts | PASS | `sprint-3` f0ccdde |
| FR-05 | F-03 | 1 | AC-03-03, AC-03-04 | TEST-03-04, 03-05 | f03-authoring.test.ts; deployed A-16 | PASS | `sprint-3` f0ccdde |
| FR-06 | F-04 | 1 | AC-04-01, AC-04-03 | TEST-04-01, 04-03 | f04-lifecycle.test.ts | PASS | `sprint-3` f0ccdde |
| FR-07 | F-04 | 1 | AC-04-02 | TEST-04-02 | f04-lifecycle.test.ts; deployed A-15 | PASS | `sprint-3` f0ccdde |
| FR-08 | F-03 | 1 | AC-03-05 | TEST-03-06 | f03-authoring.test.ts | PASS | `sprint-3` f0ccdde |
| FR-09 | F-05 | 1 | AC-05-01 | TEST-05-01 | f05-response.test.ts | PASS | `sprint-3` f0ccdde |
| FR-10 | F-05 | 1 | AC-05-02 | TEST-05-02, E2E-01 | f05-response.test.ts, e2e/journey.spec.ts; deployed A-02 | PASS | `sprint-3` f0ccdde |
| FR-11 (rev. CR-01) | F-05 | 1 + CR-01 | AC-05-07, AC-05-08…12 | TEST-05-08…12, TEST-U-15, E2E-CR01 | f05-response.test.ts, cr01-edit-response.test.ts, unit/editResponse.test.ts, e2e/sprint2.spec.ts; deployed A-05 | PASS | `sprint-3` f0ccdde |
| FR-12 | F-06 | 1 | AC-06-01, AC-06-02 | TEST-06-01, 06-02, E2E-01 | f06-summary.test.ts; deployed A-06 | PASS | `sprint-3` f0ccdde |
| FR-13 | F-07 | 2 | AC-07-01…07 | TEST-07-01…07, TEST-U-07, E2E-03 | f07-visit-codes.test.ts, unit/visitCodes.test.ts, client VisitCodeField.test.tsx | PASS | `sprint-3` f0ccdde |
| FR-14 | F-08 | 2 | AC-08-01…06 | TEST-08-01…06, TEST-U-08 | f08-closing.test.ts, unit/closing.test.ts | PASS | `sprint-3` f0ccdde |
| FR-15 | F-09 | 2 | AC-09-01…06 | TEST-09-01…06, TEST-U-09a/b, E2E-03 | f09-multiple-choice.test.ts, unit/surveyRules.test.ts, unit/responseRules.test.ts | PASS | `sprint-3` f0ccdde |
| FR-16 | F-10 | 2 | AC-10-01…05 | TEST-10-01…05, TEST-U-10 | f10-export.test.ts, unit/csvExport.test.ts, client DownloadCsv.test.tsx | PASS | `sprint-3` f0ccdde |
| FR-17 | F-11 | 3 | AC-11-01…05 | TEST-U-11, TEST-11-01…05, TEST-UI-11, E2E-06 | unit/anonymity.test.ts, f11-anonymous.test.ts, client Anonymous.test.tsx, e2e/sprint3.spec.ts; deployed A-17…A-20 | PASS | `sprint-3` f0ccdde |
| FR-18 | F-12 | 3 | AC-12-01…03 | TEST-U-12, TEST-12-01/02, TEST-UI-12, E2E-04 | unit/dateRange.test.ts, f12-analysis.test.ts, client DateFilter.test.tsx, e2e/sprint3.spec.ts; deployed A-13, A-14 | PASS | `sprint-3` f0ccdde |
| FR-19 | F-13 | 3 | AC-13-01…05 | TEST-13-01…05, TEST-U-13, E2E-05 | f13-duplicate.test.ts, unit/duplicate.test.ts, e2e/sprint2.spec.ts | PASS | `sprint-3` f0ccdde |
| BR-01 | F-05, F-11 | 1, 3 | AC-05-03, AC-11-01 | TEST-05-03, TEST-05-09, TEST-11-01 | f05-response.test.ts, f11-anonymous.test.ts; deployed A-03, A-18 | PASS | `sprint-3` f0ccdde |
| BR-02 | F-05 | 1 | AC-05-04 | TEST-05-04, 05-05 | f05-response.test.ts; deployed A-15 | PASS | `sprint-3` f0ccdde |
| BR-03 | F-05, F-09 | 1, 2 | AC-05-05, AC-09-04 | TEST-05-06, 05-07, TEST-U-02, TEST-U-09b | f05-response.test.ts, unit/responseRules.test.ts; deployed A-04 | PASS | `sprint-3` f0ccdde |
| BR-04 | F-04 | 1 | AC-04-03, AC-04-04 | TEST-04-03, 04-04, TEST-U-01 | f04-lifecycle.test.ts, unit/surveyRules.test.ts | PASS | `sprint-3` f0ccdde |
| BR-05 | F-03 | 1 | AC-03-04 | TEST-03-05 | f03-authoring.test.ts, client uat-regression.test.tsx; deployed A-16 | PASS | `sprint-3` f0ccdde |
| BR-06 | F-02, F-03, F-04, F-06…F-08, F-10, F-12, F-13 | 1–3 | AC-02-03, AC-06-03, AC-07-06, AC-08-06, AC-10-05, AC-13-04, TEST-12-02 | TEST-02-03, 06-03, 07-06, 08-06, 10-05, 13-04, 12-02 | f02-ownership.test.ts and feature files; deployed A-07…A-09 | PASS | `sprint-3` f0ccdde |
| BR-07 | F-02, F-05 | 1 | AC-02-02, AC-05-07, AC-05-12 | TEST-02-02, 05-08, 05-12 | f02-access.test.ts, f05-response.test.ts, cr01-edit-response.test.ts; deployed A-11, A-12 | PASS | `sprint-3` f0ccdde |
| BR-08 | F-03 | 1 | AC-03-02 | TEST-03-02, 03-03, TEST-U-03 | f03-authoring.test.ts, unit/surveyRules.test.ts | PASS | `sprint-3` f0ccdde |
| BR-09 | F-07 | 2 | AC-07-03…05 | TEST-07-03…05, E2E-03 | f07-visit-codes.test.ts, e2e/sprint2.spec.ts | PASS | `sprint-3` f0ccdde |
| BR-10 | F-11 | 3 | AC-11-02, AC-11-03 | TEST-U-11, TEST-11-02, TEST-11-03, E2E-06 | unit/anonymity.test.ts, f11-anonymous.test.ts, e2e/sprint3.spec.ts; deployed A-19, A-20 | PASS | `sprint-3` f0ccdde |
| BR-11 | F-08 | 2 | AC-08-02…05 | TEST-08-02…05, TEST-U-08 | f08-closing.test.ts, unit/closing.test.ts | PASS | `sprint-3` f0ccdde |
| BR-12 | F-09 | 2 | AC-09-02, AC-09-04 | TEST-09-02, 09-04, TEST-U-09a/b | f09-multiple-choice.test.ts | PASS | `sprint-3` f0ccdde |
| BR-13 | F-10 | 2 | AC-10-02 | TEST-10-02, TEST-U-10 | f10-export.test.ts, unit/csvExport.test.ts | PASS | `sprint-3` f0ccdde |
| BR-14 | F-13 | 3 | AC-13-01…03 | TEST-13-01…03, TEST-U-13 | f13-duplicate.test.ts, unit/duplicate.test.ts | PASS | `sprint-3` f0ccdde |
| BR-15 (CR-01) | F-05 | CR-01 | AC-05-08…11 | TEST-05-09…11, TEST-U-15, E2E-CR01 | cr01-edit-response.test.ts, unit/editResponse.test.ts | PASS | `sprint-3` f0ccdde |
| NFR-01 | F-01 | 1 | bcrypt cost ≥ 10, no plaintext | TEST-01-06 | f01-auth.test.ts | PASS | `sprint-3` f0ccdde |
| NFR-02 | F-02 | 1–3 | 401 / 403 / 404 on every protected route | TEST-02-01…03 (route table incl. Sprint 2–3 routes) | f02-access.test.ts, tests/helpers/routes.ts; deployed A-01, A-07…A-12 | PASS | `sprint-3` f0ccdde; revision donjaicheck-00010-q7v |
| NFR-03 | F-01 | 1 | 256-bit token, hashed, httpOnly, 8 h | TEST-01-04, 01-07 | f01-auth.test.ts | PASS | `sprint-3` f0ccdde |
| NFR-04 | R-01 | 1 / Lab 5 | data survives restart and redeploy | Restart + redeploy check | Measured 12 Dec: survey 10 with 500 responses read before (rev. 00009-l4r) and after a restart (rev. 00010-q7v) — `perf_summary.py` output | PASS | `sprint-3` f0ccdde; revisions 00009-l4r → 00010-q7v |
| NFR-05 | F-12 | 3 | p95 ≤ 1000 ms, 500 responses, deployed | PERF-01 | `deploy/perf_summary.py`, 50 sequential requests: p50 274.3 ms, **p95 481.3 ms**, max 503.5 ms | PASS | `sprint-3` f0ccdde; revision 00009-l4r, 12 Dec 12:03 |
| NFR-06 | R-02 | 1–3 | field errors; loading/empty/error states | E2E-02, E2E-04, M-01, M-02 | e2e/journey.spec.ts, e2e/sprint3.spec.ts, client tests | PASS (automated); manual UI check in UAT round 2 pending | `sprint-3` f0ccdde |
| NFR-07 | R-01 | 1 / Lab 5 | config from env; no secret in Git | Review checklist | `.env.example`, Secret Manager; reviewed in every PR | PASS (review) | `sprint-3` f0ccdde |
| NFR-08 | F-11 | 3 | no owner query joins anonymous answers to identity | TEST-11-02, M-11 schema review | f11-anonymous.test.ts; schema review in PR #60 (Response.respondentId NULL, Participation not exposed); deployed A-19 | PASS | `sprint-3` f0ccdde |

## Coverage status

- All 19 FR, 15 BR and 8 NFR are allocated to a feature or system responsibility, a sprint, acceptance criteria or a measurable target, and an executed check.
- **No requirement is without a passing test or measurement.** The only open item is NFR-06's manual UI check, which is part of the independent UAT round 2 (`docs/uat/final-uat-round2.md`); its result is recorded in the register when UP2U reports.
- Approved changes: SRS v1.1–v1.4 (BR-12…BR-15, D-08…D-11, CR-01). See [register.md](register.md).

## Version history

| Version | Date | Change |
|---|---|---|
| 1.0 | 13 Nov 2026 | Sprint 1 baseline |
| 2.0 | 25 Nov 2026 | Deliverable 2: Sprint 2, CR-01, F-13; F-11/F-12 not yet implemented |
| 3.0 | 12 Dec 2026 | Final: F-11, F-12, PERF-01 and restart check; result and version columns; deployed acceptance checks A-01…A-20 |
