# Donjaicheck — Feature Inventory

Version 1.3 (Final Delivery). Requirement IDs refer to [srs.md](srs.md).

| ID | Feature / responsibility | Description | Requirements | Depends on | Sprint |
|---|---|---|---|---|---|
| F-01 | Authentication and session | Email/password login, logout, current user; bcrypt hashes; DB-stored hashed session token in httpOnly cookie; 8 h expiry. | FR-01, FR-02, FR-03, NFR-01, NFR-03 | — | 1 |
| F-02 | Role and ownership enforcement (cross-cutting) | `requireAuth`, `requireRole`, ownership-scoped queries for surveys and responses; uniform 401/403/404 error shape. | BR-06, BR-07, NFR-02 | F-01 | 1 |
| F-03 | Survey authoring | Owner creates and edits draft surveys with RATING, SINGLE_CHOICE and TEXT questions; lists own surveys. | FR-04, FR-05, FR-08, BR-05, BR-08, NFR-06 | F-01, F-02 | 1 |
| F-04 | Survey lifecycle | Publish and close own surveys with transition validation. | FR-06, FR-07, BR-04 | F-03 | 1 |
| F-05 | Survey response | Respondent lists published surveys, submits a validated response once, sees confirmation, views own response; **CR-01:** may correct it within 30 min, max 3 times. | FR-09, FR-10, FR-11, BR-01, BR-02, BR-03, BR-07, BR-15 | F-04 | 1 (+ CR-01) |
| F-06 | Aggregate summary | Owner sees response count, rating averages/distributions, option counts and text answers for own survey. | FR-12, BR-06 | F-05 | 1 |
| F-07 | Visit-code eligibility | Owner generates single-use visit codes; respondents must enter one to answer a restricted survey. | FR-13, BR-09 | F-05 | 2 |
| F-08 | Scheduled closing | Optional `closesAt`; responses rejected after it; status shown as CLOSED. | FR-14, BR-11 | F-04 | 2 |
| F-09 | Multiple-choice questions | New question type with min/max selections and aggregate counts. | FR-15, BR-12, BR-03 (extended) | F-03, F-06 | 2 |
| F-10 | CSV export | Owner downloads responses of own survey as CSV; identified surveys include name and email, anonymous surveys only date and answers (from 3 responses, D-10). | FR-16, BR-06, BR-13 | F-06 | 2 |
| F-11 | Anonymous mode | Separate participation record and unlinked answers; threshold of 3 responses before results or CSV are shown. | FR-17, BR-10, NFR-08 | F-05, F-06 | 3 |
| F-12 | Advanced analysis | Bangkok date-range filter, per-question bars with count and %, summary aggregated in SQL (p95 ≤ 1 s for 500 responses). | FR-18, NFR-05 | F-06 | 3 |
| F-13 | Survey duplication | Copy an existing survey into a new draft. | FR-19, BR-14 | F-03 | 3 |
| R-01 | Delivery and configuration (system responsibility) | Environment-based configuration, Docker image, CI checks, GCP Cloud Run + Cloud SQL deployment, persistence across redeploys. | NFR-04, NFR-07 | — | 1 (design), Lab 5 (deploy) |
| R-02 | UI states and validation (system responsibility) | Shared loading/empty/error components and inline form errors. | NFR-06 | — | 1 |

## Implementation status (Final Delivery, release `sprint-3` = f0ccdde)

| Feature | Status | Evidence |
|---|---|---|
| F-01 … F-06 | Complete — accepted in Lab 6 UAT; re-tested in UAT round 2 (R-01…R-04) | tag `sprint-1`, `uat-s1-fix1`; regression suite |
| CR-01 (F-05 change) | Complete — tested | Lab 7, tag `sprint-2`; TEST-05-09…12, E2E-CR01 |
| F-07, F-08, F-09, F-10 | Complete — tested; independent UAT in round 2 (N-01…N-05) | tag `sprint-2` |
| F-11 Anonymous mode | Complete — tested (unit, API, UI, E2E, deployed A-17…A-20) | PR #60, tag `sprint-3` |
| F-12 Advanced analysis | Complete — tested; NFR-05 p95 481 ms on Cloud Run | PR #62, tag `sprint-3` |
| F-13 Survey duplication | Complete — tested | tag `d2-rc`, regression |
| R-01, R-02 | Complete | Lab 5 pipeline, restart check 12 Dec, E2E |

## Version history
| Version | Date | Change |
|---|---|---|
| 1.0 | 13 Nov 2026 | Sprint 1 baseline |
| 1.2 | 25 Nov 2026 | BR-12…BR-15 linked; CR-01 noted on F-05; status table |
| 1.3 | 12 Dec 2026 | Final status; F-10/F-11/F-12 descriptions match the released behaviour (D-10) |
