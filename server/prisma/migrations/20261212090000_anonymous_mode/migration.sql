-- F-11 Anonymous mode (FR-17, BR-10, NFR-08)
ALTER TABLE "Survey" ADD COLUMN "anonymous" BOOLEAN NOT NULL DEFAULT false;

-- Anonymous responses carry no respondent. The unique (surveyId, respondentId) key still applies
-- to identified rows (PostgreSQL treats NULLs as distinct).
ALTER TABLE "Response" ALTER COLUMN "respondentId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "Participation" (
    "id" SERIAL NOT NULL,
    "surveyId" INTEGER NOT NULL,
    "respondentId" INTEGER NOT NULL,

    CONSTRAINT "Participation_pkey" PRIMARY KEY ("id")
);

-- BR-01 for anonymous surveys
CREATE UNIQUE INDEX "Participation_surveyId_respondentId_key" ON "Participation"("surveyId", "respondentId");
CREATE INDEX "Participation_respondentId_idx" ON "Participation"("respondentId");

-- AddForeignKey
ALTER TABLE "Participation" ADD CONSTRAINT "Participation_surveyId_fkey" FOREIGN KEY ("surveyId") REFERENCES "Survey"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Participation" ADD CONSTRAINT "Participation_respondentId_fkey" FOREIGN KEY ("respondentId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
