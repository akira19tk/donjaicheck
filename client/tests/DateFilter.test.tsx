/** F-12 UI — TEST-UI-12 / AC-12-03: date filter, range line and bars */
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { SummaryPage, rangeLine } from "../src/pages/owner/SummaryPage";

afterEach(() => vi.restoreAllMocks());

const body = (count: number, range: unknown) =>
  JSON.stringify({
    survey: { id: 3, title: "Dinner", status: "PUBLISHED", anonymous: false },
    responseCount: count,
    range,
    hidden: false,
    questions: [
      { questionId: 1, position: 1, text: "Taste", type: "RATING", answered: count, average: 4, distribution: { "1": 0, "2": 0, "3": 1, "4": 0, "5": count - 1 } },
      { questionId: 2, position: 2, text: "Dish", type: "SINGLE_CHOICE", answered: count, options: [{ optionId: 9, label: "Pad Thai", count }] },
    ],
  });

describe("F-12 summary date filter", () => {
  it("rangeLine wording", () => {
    expect(rangeLine(12, { from: "2026-11-01", to: "2026-11-15" })).toBe("12 responses between 1 Nov 2026 and 15 Nov 2026");
    expect(rangeLine(1, null)).toBe("1 response in total");
    expect(rangeLine(2, { from: "2026-11-05", to: null })).toBe("2 responses from 5 Nov 2026");
  });

  it("applies the filter, reloads with from/to and shows bars with count and % (AC-12-03)", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) =>
      String(input).includes("from=") ? new Response(body(2, { from: "2026-11-01", to: "2026-11-05" }), { status: 200 }) : new Response(body(3, null), { status: 200 })
    );
    render(
      <MemoryRouter initialEntries={["/owner/surveys/3/summary"]}>
        <Routes>
          <Route path="/owner/surveys/:id/summary" element={<SummaryPage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(await screen.findByTestId("range-line")).toHaveTextContent("3 responses in total");
    fireEvent.change(screen.getByLabelText("From"), { target: { value: "2026-11-01" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2026-11-05" } });
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByText("2 responses between 1 Nov 2026 and 5 Nov 2026")).toBeInTheDocument();
    expect(String(fetchMock.mock.calls.at(-1)![0])).toContain("/api/owner/surveys/3/summary?from=2026-11-01&to=2026-11-05");
    expect(screen.getByRole("img", { name: "Pad Thai: 2" })).toBeInTheDocument();
    expect(screen.getByText("2 (100%)")).toBeInTheDocument();
  });
});
