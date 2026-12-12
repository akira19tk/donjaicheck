/**
 * Idempotent seed (system-sds.md §2, D-06).
 * - Survey owners: always created; password from ADMIN_PASSWORD (required).
 * - Demo respondents: created when SEED_DEMO_DATA is "true"; password from DEMO_USER_PASSWORD.
 * Passwords are never written in code and never printed. Existing users keep their passwords.
 */
import "dotenv/config";
import { PrismaClient, Role } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { randomBytes } from "crypto";
import { hashPassword } from "../src/lib/auth";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`ERROR: ${name} must be set to run the seed (see server/.env.example).`);
    process.exit(1);
  }
  return value;
}

async function upsertUser(email: string, name: string, role: Role, password: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return existing;
  return prisma.user.create({
    data: { email, name, role, passwordHash: await hashPassword(password) },
  });
}

export const OWNERS = [
  { email: "manager@donjai.test", name: "Somchai (Donjai Siam manager)" },
  { email: "manager2@donjai.test", name: "Malee (Donjai Ari manager)" },
];
export const RESPONDENTS = [
  { email: "customer1@donjai.test", name: "Customer One" },
  { email: "customer2@donjai.test", name: "Customer Two" },
  { email: "customer3@donjai.test", name: "Customer Three" },
];

/** Sample surveys for the first owner, created once (matched by title). */
async function seedSampleSurveys(ownerId: number) {
  const exists = (title: string) => prisma.survey.findFirst({ where: { ownerId, title } });

  const published = "Dinner experience at Donjai Siam";
  if (!(await exists(published))) {
    await prisma.survey.create({
      data: {
        ownerId,
        title: published,
        description: "Thank you for dining with us! This short survey takes about one minute.",
        status: "PUBLISHED",
        publishedAt: new Date(),
        questions: {
          create: [
            { position: 1, text: "How would you rate the taste of your food?", type: "RATING", required: true },
            { position: 2, text: "How fast was the service?", type: "RATING", required: true },
            {
              position: 3,
              text: "Which dish did you enjoy most?",
              type: "SINGLE_CHOICE",
              required: true,
              options: {
                create: ["Pad Thai", "Tom Yum Goong", "Green curry", "Mango sticky rice"].map((label, i) => ({ position: i + 1, label })),
              },
            },
            { position: 4, text: "Anything we could do better?", type: "TEXT", required: false },
          ],
        },
      },
    });
  }

  const draft = "Lunch set menu feedback (draft)";
  if (!(await exists(draft))) {
    await prisma.survey.create({
      data: {
        ownerId,
        title: draft,
        questions: { create: [{ position: 1, text: "Was the lunch set good value for money?", type: "RATING", required: true }] },
      },
    });
  }
}

/** PERF-01 / NFR-05 (F-12): title of the load-test survey, matched to keep the seed idempotent. */
export const PERF_SURVEY_TITLE = "PERF-01 load survey (500 responses)";
const PERF_RESPONSES = 500;

/**
 * SEED_PERF_DATA=true: 500 synthetic respondents (perf-001…500@donjai.test, sign-in disabled by a random
 * password nobody knows) and one published survey with 500 responses spread over 30 days. Synthetic data only.
 */
async function seedPerfSurvey(ownerId: number) {
  if (await prisma.survey.findFirst({ where: { ownerId, title: PERF_SURVEY_TITLE } })) return false;
  const passwordHash = await hashPassword(randomBytes(24).toString("hex"));
  await prisma.user.createMany({
    data: Array.from({ length: PERF_RESPONSES }, (_, i) => {
      const n = String(i + 1).padStart(3, "0");
      return { email: `perf-${n}@donjai.test`, name: `Load test ${n}`, role: Role.RESPONDENT, passwordHash };
    }),
    skipDuplicates: true,
  });
  const users = await prisma.user.findMany({ where: { email: { startsWith: "perf-", endsWith: "@donjai.test" } }, orderBy: { email: "asc" }, take: PERF_RESPONSES });
  const survey = await prisma.survey.create({
    data: {
      ownerId,
      title: PERF_SURVEY_TITLE,
      description: "Synthetic data for the NFR-05 performance check. Not a real survey.",
      status: "PUBLISHED",
      publishedAt: new Date(Date.now() - 31 * 86400_000),
      questions: {
        create: [
          { position: 1, text: "Food taste", type: "RATING" },
          { position: 2, text: "Main dish", type: "SINGLE_CHOICE", options: { create: ["Pad Thai", "Tom Yum", "Green curry", "Som Tam"].map((label, j) => ({ position: j + 1, label })) } },
          { position: 3, text: "Extras", type: "MULTIPLE_CHOICE", required: false, minSelections: 0, maxSelections: 3, options: { create: ["Rice", "Egg", "Soup"].map((label, j) => ({ position: j + 1, label })) } },
          { position: 4, text: "Comment", type: "TEXT", required: false },
        ],
      },
    },
    include: { questions: { include: { options: true }, orderBy: { position: "asc" } } },
  });
  const [q1, q2, q3, q4] = survey.questions;
  for (let i = 0; i < users.length; i++) {
    await prisma.response.create({
      data: {
        surveyId: survey.id,
        respondentId: users[i].id,
        submittedAt: new Date(Date.now() - ((i * 37) % 30) * 86400_000 - (i % 24) * 3600_000),
        answers: {
          create: [
            { questionId: q1.id, ratingValue: (i % 5) + 1 },
            { questionId: q2.id, optionId: q2.options[i % 4].id },
            { questionId: q3.id, selections: { create: q3.options.filter((_, j) => (i + j) % 2 === 0).map((o) => ({ optionId: o.id })) } },
            { questionId: q4.id, textValue: `Synthetic comment ${i + 1}` },
          ],
        },
      },
    });
  }
  return true;
}

async function main() {
  const ownerPassword = required("ADMIN_PASSWORD");
  const owners = [];
  for (const o of OWNERS) owners.push(await upsertUser(o.email, o.name, Role.SURVEY_OWNER, ownerPassword));

  const demo = (process.env.SEED_DEMO_DATA ?? (process.env.NODE_ENV === "production" ? "false" : "true")) === "true";
  if (demo) {
    const customerPassword = required("DEMO_USER_PASSWORD");
    for (const r of RESPONDENTS) await upsertUser(r.email, r.name, Role.RESPONDENT, customerPassword);
    await seedSampleSurveys(owners[0].id);
  }

  // F-12 / PERF-01: optional load-test data (run the migrate job once with SEED_PERF_DATA=true).
  if (process.env.SEED_PERF_DATA === "true") {
    const created = await seedPerfSurvey(owners[0].id);
    console.log(created ? "PERF-01 survey with 500 responses created." : "PERF-01 survey already exists.");
  }

  console.log(`Seed complete: ${OWNERS.length} owners${demo ? `, ${RESPONDENTS.length} demo respondents, sample surveys` : ""}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
