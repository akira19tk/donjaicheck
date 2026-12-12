# Donjaicheck — Final UAT round 2: handoff and results sheet

| Item | Value |
|---|---|
| Product Team | EN-020 T&T — Thanyagorn (67070503490), Thanaporn (67070503416) |
| UAT Team (independent) | UP2U — Chutipon Homsuwan (67070503463), Napat Tantipibulsap (67070503411), who ran round 1 in Lab 6 |
| Release under test | tag `sprint-3` → `main` commit `f0ccdde` (release PR #67) |
| Deployed URL / revision | https://donjaicheck-kkb2behi3a-as.a.run.app · Cloud Run revision `donjaicheck-00010-q7v` (same image as `00009-l4r`, restarted 12 Dec 12:05) |
| Accounts | OWNER-A manager@donjai.test, OWNER-B manager2@donjai.test, CUST-1…3 customer1…3@donjai.test. Passwords are sent privately and never written here, in Git or in screenshots. |
| Time zone | Asia/Bangkok (UTC+7) |
| Round 1 | Lab 6, revision `uat-s1-fix1` / `495c8af`: Accepted (finding #36 fixed and retested) |

Use one private window (or browser profile) per account. All data is synthetic. Name every new survey `<case> <team> <HHMM>`, for example `N-07 UP2U 1430`. Do **not** use the seeded "PERF-01 load survey" (performance data) or "Dinner experience at Donjai Siam".

Result values: **PASS** (actual matches expected), **FAIL** (open a GitHub Issue with label `uat`: steps, expected, actual, severity, screenshot), **BLOCKED** (cannot run; say why). Write what you actually see. One screenshot per case at least, named `EV-R2-<case>`.

**Start N-04 first** — it waits about 3 minutes for the closing time.

## Retests from round 1 (behaviour touched by Sprints 2–3)

The steps are the Lab 6 cases (`docs/labs/lab-06/uat-plan.md` in the repository); run them on the new revision.

| Case | Round 1 | What changed since | Expected (summary) |
|---|---|---|---|
| R-01 | UAT-01 normal journey | Summary rewritten with database aggregation (F-12) | 1 response; Q1 average **4.00**, bar "4 ★" = 1; Pad Thai 1; one comment. The summary now also shows a From/To filter and "1 response in total". |
| R-02 | UAT-02 rules and boundaries | CR-01 allows corrections (decision D-04 changed) | Required-answer error with other answers kept; invalid duplicate options rejected; summary 2 responses, average 4.50. Step 4: CUST-1 sees the **existing** answers (no second form); an **Edit my answers** link may appear within 30 minutes — this is CR-01, not a defect. |
| R-03 | UAT-03 forbidden role / ownership (+ #36) | New owner endpoints: export.csv, duplicate, summary with dates | As in round 1 (404 for OWNER-B, 403 for CUST-3, "Response not found."). Also: OWNER-B `…/api/owner/surveys/<S>/export.csv` → 404 `NOT_FOUND`; CUST-3 same URL → 403 `FORBIDDEN`; no data in either body. |
| R-04 | UAT-04 state and persistence | Scheduled closing (F-08) shares the close path | Edit URL refused after publish; Close → **Closed**, not re-openable; closed survey not answerable; data unchanged after log out / log in. |

## New features (Sprints 2–3)

| Case | Feature / AC | Steps | Expected |
|---|---|---|---|
| N-01 | F-07 visit codes · AC-07-01…05 | OWNER-A: new survey with **Require a visit code** ticked, one RATING question; Save draft, Publish; on the detail page enter Number of codes `2` → **Generate codes**. CUST-1: answer with code 1 typed in lower case. CUST-2: answer with the **same** code. CUST-2: answer with `ZZZZ-ZZZZ`. | Two codes like `AB3K-9QXZ`. CUST-1 is accepted (lower case works). CUST-2 sees "This visit code has already been used" **once**, next to the field (DEF-04 fixed), then "This visit code is not valid for this survey"; nothing is stored for CUST-2. Owner detail shows **1 of 2 used**. |
| N-02 | F-09 multiple choice · AC-09-01…03 | OWNER-A: survey with a MULTIPLE_CHOICE question, options `Rice`, `Egg`, `Soup`, Max selections `2`; publish. CUST-1: tick 3 options and submit; then tick Rice + Egg and submit. | Hint "Choose 1–2". Three ticks are rejected with a message at the question; two are accepted and the confirmation lists "Rice, Egg". Summary: Rice 1, Egg 1, Soup 0, with the note that percentages can add up to more than 100%. |
| N-03 | CR-01 correct own response · AC-05-08 | Continue N-02 as CUST-1: **Edit my answers** → change to Egg + Soup → **Save changes**. Repeat until no edits are left. Then CUST-2 types CUST-1's `…/responses/<id>/edit` URL. | "Your answers were updated."; "2 edits left", then 1, then the link disappears after 3 edits. Summary of N-02 still **1 response** with the latest choice. CUST-2 gets "This survey is not available." and no form with CUST-1's answers. |
| N-04 | F-08 scheduled closing · AC-08-01…04 | OWNER-A: publish a survey; in **Closing time** set a time 3 minutes from now → **Save closing time**. CUST-3 opens it before the time (do not submit). Wait until the time has passed, then CUST-3 clicks **Submit answers** on the open page, and reloads. | Owner: "Closing time saved." and "Closes automatically on …". CUST-3 sees "Open until …". After the time: submission refused ("closed"), after reload "This survey is closed and no longer accepts responses."; owner list shows **Closed**. A closing time in the past is refused when saving. |
| N-05 | F-10 CSV export · AC-10-01…04 | OWNER-A: on the N-02 summary click **Download CSV**; open the file in Google Sheets or Excel. Use a survey whose title or text answer contains a comma, a quote and Thai text (for example answer `Aroi, "very" good` followed by a Thai word). | File `donjaicheck-survey-<id>-responses.csv`; one row per response with name, email and answers; commas, quotes and Thai text intact; a text answer starting with `=` is saved with a leading `'` and is not run as a formula. |
| N-06 | F-13 duplicate · AC-13-01…05 | OWNER-A: open the closed N-04 survey → **Duplicate**. | Editor of "Copy of …" with "Copy created — edit and publish when ready."; same questions and options; status Draft, 0 responses, no closing time; the original is unchanged and still Closed. |
| N-07 | F-11 anonymous mode · AC-11-01…04 | OWNER-A: new survey with **Anonymous survey** ticked, one RATING and one TEXT question; publish. CUST-1 answers. OWNER-A opens the summary. CUST-2 and CUST-3 answer. OWNER-A reloads the summary and downloads the CSV. CUST-1 opens the survey again. | Respondent sees "Your answers are anonymous — the restaurant cannot see who wrote them." and after submitting "Thank you! Your anonymous answers were sent." with **no** link to the answers; list shows "Answered anonymously"; a second attempt shows "You have already answered this anonymous survey." With 1 response the owner sees "Results appear after 3 responses" and no CSV button; with 3 the results appear. CSV has only `submitted_date` and answers — **no** names, emails or ids. The editor of a published anonymous survey cannot be opened. |
| N-08 | F-12 date filter · AC-12-01…03 | OWNER-A: on the R-01 summary set From and To to **today** → Apply; then last week (7 days ago → yesterday) → Apply; then From = today, To = yesterday → Apply; then **Clear**. | Today: "1 response between …" and the bars as in R-01. Last week: "0 responses between …" and "No responses yet". From after To: message "from: Must be on or before to", previous results kept. Clear: "1 response in total". |
| N-09 | F-02 access to new pages | OWNER-B opens OWNER-A's N-07 `…/owner/surveys/<id>/summary?from=2026-12-01&to=2026-12-31`. CUST-1 opens `…/owner/surveys/<id>/summary`. | OWNER-B: "Survey not found."; CUST-1: sent back to Available surveys; nothing of the survey is shown. |

## Results (returned by UP2U, 12 Dec 2026)

Tested on revision `donjaicheck-00010-q7v` (`sprint-3` / f0ccdde), 12:13–12:53 Bangkok, by Chutipon Homsuwan and Napat Tantipibulsap.

| Case | Tester | Result | Actual (short) |
|---|---|---|---|
| R-01 | Chutipon Homsuwan | PASS | 1 response, average 4.00, filter line "1 response in total" |
| R-02 | Chutipon Homsuwan | PASS | required error keeps answers; duplicate options refused; 2 responses, 4.50; CR-01 link shown |
| R-03 | Chutipon Homsuwan | PASS | OWNER-B 404 incl. export.csv; CUST-3 403; other response 404 |
| R-04 | Chutipon Homsuwan | PASS | edit refused after publish; Closed; data kept after re-login |
| N-01 | Chutipon Homsuwan | PASS | used-code message once (DEF-04); invalid code refused; 1 of 2 used |
| N-02 | Chutipon Homsuwan | PASS | 3 ticks refused, 2 accepted |
| N-03 | Chutipon Homsuwan | PASS | 3 corrections, then refused; other customer gets no form |
| N-04 | Napat Tantipibulsap | PASS | past time refused; late submit refused after 12:28 |
| N-05 | Napat Tantipibulsap | PASS | CSV intact (comma, quotes, Thai); "=" prefixed |
| N-06 | Napat Tantipibulsap | PASS | Copy of … as Draft, original unchanged |
| N-07 | Chutipon Homsuwan | PASS | anonymous notice, no link, hidden at 2, shown at 3, CSV without identity |
| N-08 | Napat Tantipibulsap | PASS | today / last week / invalid range / clear |
| N-09 | Napat Tantipibulsap | PASS | OWNER-B "Survey not found."; CUST-1 sent back |

Findings: no defects. Observations OBS-01 ("1 edits left") and OBS-02 ("1 responses" on the survey detail header) — wording only, recorded in the register.

**Decision by the UAT Team:** Accepted — 12 Dec 2026 — Chutipon Homsuwan and Napat Tantipibulsap (UP2U).

## Version history
| Version | Date | Change |
|---|---|---|
| 1.0 | 12 Dec 2026 | Round 2 handoff for the Sprint 3 release `sprint-3` / `f0ccdde` |
| 1.1 | 12 Dec 2026 | Results of round 2 recorded (13/13 PASS, Accepted) |
