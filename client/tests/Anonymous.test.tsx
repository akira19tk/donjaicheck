/** F-11 UI — TEST-UI-11: hidden results, anonymous notice and confirmation without a response link */
import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { SummaryPage } from "../src/pages/owner/SummaryPage";
import { AnswerSurveyPage } from "../src/pages/respondent/AnswerSurveyPage";

afterEach(() => vi.restoreAllMocks());

const survey = {
  id: 7,
  title: "Staff feedback",
  description: "",
  status: "PUBLISHED",
  anonymous: true,
  questions: [{ id: 1, position: 1, text: "Service", type: "RATING", required: true, options: [] }],
};

const renderAnswer = () =>
  render(
    <MemoryRouter initialEntries={["/surveys/7"]}>
      <Routes>
        <Route path="/surveys/:id" element={<AnswerSurveyPage />} />
        <Route path="/responses/:id" element={<p>response page</p>} />
      </Routes>
    </MemoryRouter>
  );

describe("F-11 anonymous mode UI", () => {
  it("summary shows the 3-response message and no CSV button while hidden (AC-11-03)", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({ survey: { id: 3, title: "Staff", status: "PUBLISHED", anonymous: true }, responseCount: 2, hidden: true, minResponses: 3 }),
        { status: 200 }
      )
    );
    render(
      <MemoryRouter initialEntries={["/owner/surveys/3/summary"]}>
        <Routes>
          <Route path="/owner/surveys/:id/summary" element={<SummaryPage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(await screen.findByText("Results appear after 3 responses")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /download csv/i })).not.toBeInTheDocument();
  });

  it("the form says the answers are anonymous and confirms without opening a response (FR-17)", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (_input, init) => {
      if (init?.method === "POST") return new Response(JSON.stringify({ response: { surveyId: 7, submittedAt: "2026-12-12T04:21:00.000Z" } }), { status: 201 });
      return new Response(JSON.stringify({ survey, responseId: null, hasResponded: false }), { status: 200 });
    });
    renderAnswer();
    expect(await screen.findByText(/the restaurant cannot see who wrote them/i)).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText("4"));
    await userEvent.click(screen.getByRole("button", { name: /submit answers/i }));
    expect(await screen.findByText("Thank you! Your anonymous answers were sent.")).toBeInTheDocument();
    expect(screen.queryByText("response page")).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("a respondent who already answered sees that instead of the form (BR-01)", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ survey, responseId: null, hasResponded: true }), { status: 200 }));
    renderAnswer();
    expect(await screen.findByText("You have already answered this anonymous survey.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /submit answers/i })).not.toBeInTheDocument();
  });
});
