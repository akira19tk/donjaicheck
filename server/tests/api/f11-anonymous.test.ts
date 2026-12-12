/** F-11 Anonymous mode — TEST-11-01 … TEST-11-04 (TEST-11-05 = the full Sprint 1–2 suite) */
import { beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../../src/prisma";
import { createUser, resetDb } from "../helpers/db";
import { api, loginAs } from "../helpers/http";

type Created = { id: number; questions: { id: number }[] };
let owner: { id: number; email: string };
let rs: { id: number; name: string; email: string }[];
let cO: string;
let cR: string[];

const body = (extra: Record<string, unknown> = {}) => ({
  title: "Anonymous staff feedback",
  questions: [
    { text: "Service", type: "RATING" },
    { text: "Anything else?", type: "TEXT", required: false },
  ],
  anonymous: true,
  ...extra,
});
const answers = (s: Created, rating: number, text: string) => [
  { questionId: s.questions[0].id, rating },
  { questionId: s.questions[1].id, text },
];

async function createPublished(extra: Record<string, unknown> = {}): Promise<Created> {
  const created = await api.post("/api/owner/surveys", body(extra), cO);
  expect(created.status).toBe(201);
  const id = created.body.survey.id as number;
  expect((await api.post(`/api/owner/surveys/${id}/publish`, {}, cO)).status).toBe(200);
  return created.body.survey as Created;
}

const csvLines = (text: string) => text.replace(/^﻿/, "").split("\r\n").filter((l) => l !== "");

beforeAll(async () => {
  await resetDb();
  owner = await createUser("SURVEY_OWNER", "ownerAnon");
  rs = await Promise.all(["Kanokwan Identity", "Somchai Identity", "Malee Identity"].map((n, i) => createUser("RESPONDENT", `anonr${i + 1}`).then((u) => prisma.user.update({ where: { id: u.id }, data: { name: n } }))));
  cO = await loginAs(owner.email);
  cR = await Promise.all(rs.map((r) => loginAs(r.email)));
});

describe("F-11 anonymous mode", () => {
  it("TEST-11-01 stores the response without respondentId, records participation and blocks a second answer (AC-11-01)", async () => {
    const s = await createPublished();
    const first = await api.post(`/api/surveys/${s.id}/responses`, { answers: answers(s, 4, "fine") }, cR[0]);
    expect(first.status).toBe(201);
    expect(first.body.response.id).toBeUndefined();
    expect(new Date(first.body.response.submittedAt).getUTCSeconds()).toBe(0);

    const again = await api.post(`/api/surveys/${s.id}/responses`, { answers: answers(s, 2, "again") }, cR[0]);
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe("ALREADY_RESPONDED");

    const stored = await prisma.response.findMany({ where: { surveyId: s.id } });
    expect(stored).toHaveLength(1);
    expect(stored[0].respondentId).toBeNull();
    expect(await prisma.participation.count({ where: { surveyId: s.id, respondentId: rs[0].id } })).toBe(1);

    const list = await api.get("/api/surveys", cR[0]);
    const row = list.body.surveys.find((x: { id: number }) => x.id === s.id);
    expect(row).toMatchObject({ hasResponded: true, responseId: null, anonymous: true });
    const form = await api.get(`/api/surveys/${s.id}`, cR[0]);
    expect(form.body.survey.anonymous).toBe(true);
    expect(form.body.responseId).toBeNull();
  });

  it("TEST-11-02 no owner endpoint returns respondent identity (AC-11-02, NFR-08)", async () => {
    const s = await createPublished({ title: "Who said what" });
    for (let i = 0; i < 3; i++) {
      expect((await api.post(`/api/surveys/${s.id}/responses`, { answers: answers(s, i + 2, `comment ${i}`) }, cR[i])).status).toBe(201);
    }
    const detail = await api.get(`/api/owner/surveys/${s.id}`, cO);
    const summary = await api.get(`/api/owner/surveys/${s.id}/summary`, cO);
    const csv = await api.get(`/api/owner/surveys/${s.id}/export.csv`, cO);
    expect([detail.status, summary.status, csv.status]).toEqual([200, 200, 200]);
    expect(detail.body.survey.anonymous).toBe(true);
    for (const text of [JSON.stringify(detail.body), JSON.stringify(summary.body), csv.text]) {
      for (const r of rs) {
        expect(text).not.toContain(r.name);
        expect(text).not.toContain(r.email);
      }
    }
    const lines = csvLines(csv.text);
    expect(lines[0]).toBe("submitted_date,Q1 Service,Q2 Anything else?");
    expect(lines).toHaveLength(4);
    for (const l of lines.slice(1)) expect(l).toMatch(/^\d{4}-\d{2}-\d{2},/);
  });

  it("TEST-11-02 a visit code used on an anonymous survey is marked used but not linked to the response (BR-10)", async () => {
    const s = await createPublished({ title: "Anonymous with code", requiresVisitCode: true });
    const gen = await api.post(`/api/owner/surveys/${s.id}/visit-codes`, { count: 1 }, cO);
    expect(gen.status).toBe(201);
    const code = gen.body.codes[0].code as string;
    const res = await api.post(`/api/surveys/${s.id}/responses`, { answers: answers(s, 5, "ok"), visitCode: code }, cR[1]);
    expect(res.status).toBe(201);
    const row = await prisma.visitCode.findUniqueOrThrow({ where: { code } });
    expect(row.usedAt).not.toBeNull();
    expect(row.responseId).toBeNull();
  });

  it("TEST-11-03 summary and CSV are hidden below 3 responses and shown at 3 (AC-11-03)", async () => {
    const s = await createPublished({ title: "Small team" });
    for (let i = 0; i < 2; i++) {
      expect((await api.post(`/api/surveys/${s.id}/responses`, { answers: answers(s, 3, "x") }, cR[i])).status).toBe(201);
    }
    const hidden = await api.get(`/api/owner/surveys/${s.id}/summary`, cO);
    expect(hidden.status).toBe(200);
    expect(hidden.body).toMatchObject({ hidden: true, minResponses: 3, responseCount: 2 });
    expect(hidden.body.questions).toBeUndefined();
    const blocked = await api.get(`/api/owner/surveys/${s.id}/export.csv`, cO);
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe("NOT_ENOUGH_RESPONSES");

    expect((await api.post(`/api/surveys/${s.id}/responses`, { answers: answers(s, 5, "y") }, cR[2])).status).toBe(201);
    const shown = await api.get(`/api/owner/surveys/${s.id}/summary`, cO);
    expect(shown.body.hidden).toBe(false);
    expect(shown.body.responseCount).toBe(3);
    expect(shown.body.questions[0].average).toBe(3.67);
    const csv = await api.get(`/api/owner/surveys/${s.id}/export.csv`, cO);
    expect(csv.status).toBe(200);
    expect(csvLines(csv.text)).toHaveLength(4);
  });

  it("TEST-11-04 the anonymous flag can change on a draft but not after publishing (AC-11-04)", async () => {
    const draft = await api.post("/api/owner/surveys", body(), cO);
    const id = draft.body.survey.id as number;
    const bad = await api.put(`/api/owner/surveys/${id}`, body({ anonymous: "yes" }), cO);
    expect(bad.status).toBe(400);
    expect(bad.body.error.details).toContainEqual(expect.objectContaining({ field: "anonymous" }));
    const off = await api.put(`/api/owner/surveys/${id}`, body({ anonymous: false }), cO);
    expect(off.status).toBe(200);
    expect(off.body.survey.anonymous).toBe(false);

    const s = await createPublished({ title: "Locked anonymity" });
    const change = await api.put(`/api/owner/surveys/${s.id}`, body({ anonymous: false }), cO);
    expect(change.status).toBe(409);
    expect(change.body.error.code).toBe("SURVEY_NOT_EDITABLE");
    expect((await prisma.survey.findUniqueOrThrow({ where: { id: s.id } })).anonymous).toBe(true);
  });

  it("TEST-11-04 an identified survey keeps identity columns and its own-response link (AC-11-05)", async () => {
    const s = await createPublished({ title: "Named survey", anonymous: false });
    const res = await api.post(`/api/surveys/${s.id}/responses`, { answers: answers(s, 4, "named") }, cR[0]);
    expect(res.status).toBe(201);
    expect(res.body.response.id).toEqual(expect.any(Number));
    const csv = await api.get(`/api/owner/surveys/${s.id}/export.csv`, cO);
    expect(csvLines(csv.text)[0]).toBe("response_id,submitted_at,edited_at,respondent_name,respondent_email,Q1 Service,Q2 Anything else?");
    const summary = await api.get(`/api/owner/surveys/${s.id}/summary`, cO);
    expect(summary.body.hidden).toBe(false);
  });
});
