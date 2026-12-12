# F-11 Anonymous mode — Feature contract

| Item | Value |
|---|---|
| Requirements | FR-17, BR-10, NFR-08, BR-01 |
| Depends on | F-05, F-06, F-10 |
| Version | 1.1 (1.0 pre-implementation, 25 Nov; 1.1 implementation clarifications, 12 Dec — see history) |

## Behaviour and workflow
1. In the editor (DRAFT) the owner ticks **Anonymous survey** (`anonymous`). It cannot be changed after publishing.
2. The respondent form says "Your answers are anonymous — the restaurant cannot see who wrote them".
3. On submit the server, in one transaction: inserts `Participation(surveyId, respondentId)` (unique → BR-01), then inserts `Response` with `respondentId = NULL` and its answers. The two rows share no key, no timestamp column with sub-second precision and no sequence order that an owner-facing query exposes.
4. The respondent sees a confirmation but **cannot** reopen the answers later (nothing links them).
5. The owner summary of an anonymous survey shows only "Results appear after 3 responses" until `responseCount ≥ 3`; text answers are shuffled per request.
6. CSV export of an anonymous survey has only `submitted_date` (Bangkok date) and the question columns — no `response_id`, `respondent_name`, `respondent_email`, `edited_at` or `visit_code` — with rows sorted by content, and is blocked below 3 responses.

## Business rules (BR-10)
- `canShowResults(anonymous, count)` → `!anonymous || count >= 3`.
- Visit codes may be combined with anonymity; the code row stores `usedAt` but **not** `responseId` for anonymous surveys.

## API
| Method / path | Change | Errors |
|---|---|---|
| POST / PUT /api/owner/surveys(/:id) | + `anonymous` boolean | 409 `SURVEY_NOT_EDITABLE` after publish |
| POST /api/surveys/:id/responses | anonymous path as above; response body `{ "response": { "submittedAt" } }` without id | 409 `ALREADY_RESPONDED` via Participation |
| GET /api/owner/surveys/:id/summary | `{ "hidden": true, "minResponses": 3, "responseCount" }` below threshold | — |
| GET /api/owner/surveys/:id/export.csv | anonymous columns; 409 `NOT_ENOUGH_RESPONSES` below threshold | — |

## Data
Migration `anonymous_mode`: `Survey.anonymous BOOLEAN DEFAULT false`; `Response.respondentId` becomes NULLABLE (unique index kept for identified rows); table `Participation(id, surveyId, respondentId, UNIQUE(surveyId, respondentId))`; `Response.submittedAt` truncated to the minute for anonymous surveys.

## Acceptance criteria
| ID | Criterion |
|---|---|
| AC-11-01 | An anonymous survey stores responses with `respondentId` NULL and a Participation row; a second submission returns 409 `ALREADY_RESPONDED`. |
| AC-11-02 | No owner endpoint (detail, summary, CSV) returns respondent identity for an anonymous survey (NFR-08 schema review + API test). |
| AC-11-03 | Summary and CSV are hidden below 3 responses and shown at 3. |
| AC-11-04 | The anonymous flag cannot be changed after publishing. |
| AC-11-05 | Identified surveys behave exactly as in Sprints 1–2 (regression). |

## Planned tests
TEST-U-11 (`canShowResults` 0/2/3 × anonymous/identified), TEST-11-01…05 (API), schema review checklist M-11.

## Implementation (v1.1)
| Part | File |
|---|---|
| Rules | `server/src/domain/anonymity.ts` (`canShowResults`, `anonymousTimestamp`, `shuffled`), `buildAnonymousCsv` in `server/src/domain/csvExport.ts` |
| API | `server/src/routes/respondent.ts` (Participation path), `server/src/routes/owner.ts` (summary/CSV threshold, `anonymous` field) |
| Data | `server/prisma/migrations/20261212090000_anonymous_mode/migration.sql` |
| UI | Editor checkbox, detail note, respondent notice and in-page confirmation, "Answered anonymously" in the list, hidden summary message |
| Tests | `server/tests/unit/anonymity.test.ts` (TEST-U-11), `server/tests/api/f11-anonymous.test.ts` (TEST-11-01…04), `client/tests/Anonymous.test.tsx` (TEST-UI-11); TEST-11-05 = full suite |

## Version history
| Version | Date | Change |
|---|---|---|
| 1.0 | 25 Nov 2026 | Pre-implementation contract (Deliverable 2) |
| 1.1 | 12 Dec 2026 | #59: CSV also drops `response_id`, `edited_at`, `visit_code` and sorts rows (a sequential id would reveal submission order); respondent APIs return `anonymous` and `hasResponded`; client UI test TEST-UI-11 added |
