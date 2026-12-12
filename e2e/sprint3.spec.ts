/**
 * TEST-E2E-04 (F-12, AC-12-03): owner filters the summary by date; counts and bars follow the range.
 * TEST-E2E-06 (F-11, AC-11-01/03): anonymous survey — the customer sees the anonymous notice and an in-page
 * confirmation (no response link), and the owner sees "Results appear after 3 responses".
 * Requires the seeded demo accounts and their passwords in server/.env (same as journey.spec.ts).
 */
import { expect, test, type Page } from "@playwright/test";

const OWNER = { email: "manager@donjai.test", password: process.env.ADMIN_PASSWORD ?? "" };
const CUSTOMER = (n: number) => ({ email: `customer${n}@donjai.test`, password: process.env.DEMO_USER_PASSWORD ?? "" });
const SHOTS = process.env.E2E_SCREENSHOTS;
const shot = (page: Page, name: string) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true }) : Promise.resolve());

/** YYYY-MM-DD in Asia/Bangkok, `offset` days from today. */
const bangkokDay = (offset = 0) => new Date(Date.now() + 7 * 3600_000 + offset * 86400_000).toISOString().slice(0, 10);

async function login(page: Page, who: { email: string; password: string }) {
  await page.goto("/login");
  await page.getByLabel("Email *").fill(who.email);
  await page.getByLabel("Password *").fill(who.password);
  await page.getByRole("button", { name: "Log in" }).click();
}
async function logout(page: Page) {
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
}
async function createAndPublish(page: Page, title: string, anonymous: boolean) {
  await page.getByRole("link", { name: "+ New survey" }).click();
  await page.getByLabel("Title *").fill(title);
  if (anonymous) await page.getByLabel(/Anonymous survey/).check();
  await page.getByLabel("Question 1 *").fill("How was the service?");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("PUBLISHED", { exact: true })).toBeVisible();
}
async function answer(page: Page, title: string, rating: string) {
  await page.locator(".card", { hasText: title }).getByRole("link", { name: "Answer", exact: true }).click();
  await page.getByRole("radiogroup", { name: "How was the service?" }).getByText(rating, { exact: true }).click();
  await page.getByRole("button", { name: "Submit answers" }).click();
}

test.beforeEach(() => {
  test.skip(!OWNER.password || !CUSTOMER(1).password, "Set ADMIN_PASSWORD and DEMO_USER_PASSWORD in server/.env");
});

test("TEST-E2E-04 (F-12) date filter updates counts and bars", async ({ page }) => {
  const title = `E2E filter survey ${Date.now()}`;
  page.on("dialog", (d) => d.accept());
  await login(page, OWNER);
  await createAndPublish(page, title, false);
  await logout(page);

  await login(page, CUSTOMER(1));
  await answer(page, title, "4");
  await expect(page.getByText(/Thank you! Your answers were submitted/)).toBeVisible();
  await logout(page);

  await login(page, OWNER);
  await page.getByRole("link", { name: title }).click();
  await page.getByRole("link", { name: "View summary" }).click();
  await expect(page.getByTestId("range-line")).toHaveText("1 response in total");

  await page.getByLabel("From").fill(bangkokDay(0));
  await page.getByLabel("To").fill(bangkokDay(0));
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByTestId("range-line")).toContainText("1 response between");
  await expect(page.getByRole("img", { name: "4 ★: 1" })).toBeVisible();
  await expect(page.getByText("1 (100%)")).toBeVisible();
  await shot(page, "e2e04-filter-today");

  await page.getByLabel("From").fill(bangkokDay(-7));
  await page.getByLabel("To").fill(bangkokDay(-1));
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByTestId("range-line")).toContainText("0 responses between");
  await expect(page.getByText("No responses yet")).toBeVisible();

  await page.getByLabel("From").fill(bangkokDay(0));
  await page.getByLabel("To").fill(bangkokDay(-1));
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByRole("alert")).toContainText("from: Must be on or before to");
  await shot(page, "e2e04-filter-rejected");
});

test("TEST-E2E-06 (F-11) anonymous survey: notice, confirmation without a link, hidden results below 3", async ({ page }) => {
  const title = `E2E anonymous survey ${Date.now()}`;
  page.on("dialog", (d) => d.accept());
  await login(page, OWNER);
  await createAndPublish(page, title, true);
  await expect(page.getByTestId("anonymous-note")).toBeVisible();
  await logout(page);

  await login(page, CUSTOMER(3));
  await page.locator(".card", { hasText: title }).getByRole("link", { name: "Answer", exact: true }).click();
  await expect(page.getByText("Your answers are anonymous — the restaurant cannot see who wrote them.")).toBeVisible();
  await page.getByRole("radiogroup", { name: "How was the service?" }).getByText("5", { exact: true }).click();
  await page.getByRole("button", { name: "Submit answers" }).click();
  await expect(page.getByText("Thank you! Your anonymous answers were sent.")).toBeVisible();
  await expect(page).not.toHaveURL(/\/responses\//);
  await shot(page, "e2e06-anonymous-sent");
  await page.getByRole("link", { name: "Back to surveys" }).click();
  await expect(page.locator(".card", { hasText: title }).getByText("Answered anonymously")).toBeVisible();
  await logout(page);

  await login(page, OWNER);
  await page.getByRole("link", { name: title }).click();
  await page.getByRole("link", { name: "View summary" }).click();
  await expect(page.getByText("Results appear after 3 responses")).toBeVisible();
  await expect(page.getByRole("button", { name: /download csv/i })).toHaveCount(0);
  await shot(page, "e2e06-owner-hidden");
});
