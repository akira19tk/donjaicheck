/** F-12 Advanced analysis — TEST-12-01, TEST-12-02 */
import { beforeAll, describe, expect, it } from "vitest";
import { prisma } from "../../src/prisma";
import { createUser, resetDb } from "../helpers/db";
import { api, loginAs } from "../helpers/http";

let cO: string;
let cOther: string;
let surveyId: number;

beforeAll(async () => {
  await resetDb();
  const owner = await createUser("SURVEY_OWNER", "ownerF12");
  const other = await createUser("SURVEY_OWNER", "otherF12");
  const rs = await Promise.all([1, 2, 3].map((i) => createUser("RESPONDENT", `f12r${i}`)));
  cO = await loginAs(owner.email);
  cOther = await loginAs(other.email);
  const cR = await Promise.all(rs.map((r) => loginAs(r.email)));
  const created = await api.post(
    "/api/owner/surveys",
    {
      title: "Branch visits",
      questions: [
        { text: "Taste", type: "RATING" },
        { text: "Dish", type: "SINGLE_CHOICE", options: ["Pad Thai", "Tom Yum"] },
        { text: "Extras", type: "MULTIPLE_CHOICE", options: ["Rice", "Egg", "Soup"], required: false },
        { text: "Comment", type: "TEXT", required: false },
      ],
    },
    cO
  );
  const s = created.body.survey;
  surveyId = s.id;
  await api.post(`/api/owner/surveys/${surveyId}/publish`, {}, cO);
  const [q1, q2, q3, q4] = s.questions;
  const rows: [number, number, number[], string, string][] = [
    [5, 0, [0, 1], "first", "2026-11-01T00:05:00+07:00"], // just after midnight Bangkok on 1 Nov
    [3, 0, [1], "second", "2026-11-05T23:30:00+07:00"], // last hour of 5 Nov (boundary)
    [1, 1, [2], "third", "2026-11-10T12:00:00+07:00"],
  ];
  for (let i = 0; i < rows.length; i++) {
    const [rating, opt, extras, text, at] = rows[i];
    const res = await api.post(
      `/api/surveys/${surveyId}/responses`,
      {
        answers: [
          { questionId: q1.id, rating },
          { questionId: q2.id, optionId: q2.options[opt].id },
          { questionId: q3.id, optionIds: extras.map((e) => q3.options[e].id) },
          { questionId: q4.id, text },
        ],
      },
      cR[i]
    );
    expect(res.status).toBe(201);
    await prisma.response.update({ where: { id: res.body.response.id }, data: { submittedAt: new Date(at) } });
  }
});

describe("F-12 date filter", () => {
  it("TEST-12-01 a range covering 2 of 3 days aggregates only those responses (AC-12-01, inclusive Bangkok days)", async () => {
    const res = await api.get(`/api/owner/surveys/${surveyId}/summary?from=2026-11-01&to=2026-11-05`, cO);
    expect(res.status).toBe(200);
    expect(res.body.range).toEqual({ from: "2026-11-01", to: "2026-11-05" });
    expect(res.body.responseCount).toBe(2);
    const [rating, single, multi, text] = res.body.questions;
    expect(rating).toMatchObject({ answered: 2, average: 4, distribution: { "1": 0, "2": 0, "3": 1, "4": 0, "5": 1 } });
    expect(single.options.map((o: { count: number }) => o.count)).toEqual([2, 0]);
    expect(multi).toMatchObject({ answered: 2 });
    expect(multi.options.map((o: { count: number }) => o.count)).toEqual([1, 2, 0]);
    expect([...text.texts].sort()).toEqual(["first", "second"]);
  });

  it("TEST-12-01 one-sided ranges and no range", async () => {
    const from = await api.get(`/api/owner/surveys/${surveyId}/summary?from=2026-11-05`, cO);
    expect(from.body.responseCount).toBe(2);
    expect(from.body.range).toEqual({ from: "2026-11-05", to: null });
    const all = await api.get(`/api/owner/surveys/${surveyId}/summary`, cO);
    expect(all.body.responseCount).toBe(3);
    expect(all.body.range).toBeNull();
    expect(all.body.questions[0].average).toBe(3);
  });

  it("TEST-12-02 invalid dates, from > to and long ranges return 400 with details (AC-12-02)", async () => {
    const cases: [string, string][] = [
      ["from=2026-11-10&to=2026-11-01", "from"],
      ["from=abc", "from"],
      ["to=2026-13-01", "to"],
      ["from=2026-01-01&to=2027-01-02", "to"],
    ];
    for (const [q, field] of cases) {
      const res = await api.get(`/api/owner/surveys/${surveyId}/summary?${q}`, cO);
      expect(res.status, q).toBe(400);
      expect(res.body.code).toBe("VALIDATION_FAILED");
      expect(res.body.details[0].field).toBe(field);
    }
  });

  it("TEST-12-02 another owner still gets 404 with a range (BR-06)", async () => {
    const res = await api.get(`/api/owner/surveys/${surveyId}/summary?from=2026-11-01&to=2026-11-05`, cOther);
    expect(res.status).toBe(404);
    expect(res.body.questions).toBeUndefined();
  });
});
