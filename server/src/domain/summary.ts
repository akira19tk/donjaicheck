/**
 * Pure aggregate computation — F-06 (FR-12). Unit-tested in tests/unit/summary.test.ts.
 * Text answers are returned without respondent identity (decision D-03).
 */
import type { QuestionTypeName } from "./surveyRules";

export interface SummaryQuestion {
  id: number;
  position: number;
  text: string;
  type: QuestionTypeName;
  options: { id: number; label: string }[];
}

export interface SummaryAnswer {
  questionId: number;
  ratingValue: number | null;
  optionId: number | null;
  textValue: string | null;
  /** F-09: selected option ids of a MULTIPLE_CHOICE answer (empty otherwise) */
  optionIds?: number[];
  submittedAt: Date;
}

export function buildSummary(questions: SummaryQuestion[], answers: SummaryAnswer[]) {
  return questions.map((q) => {
    const mine = answers.filter((a) => a.questionId === q.id);
    const base = { questionId: q.id, position: q.position, text: q.text, type: q.type };

    if (q.type === "RATING") {
      const values = mine.map((a) => a.ratingValue).filter((v): v is number => v !== null);
      const distribution: Record<string, number> = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };
      for (const v of values) distribution[String(v)] += 1;
      const average = values.length ? Math.round((values.reduce((s, v) => s + v, 0) / values.length) * 100) / 100 : null;
      return { ...base, answered: values.length, average, distribution };
    }

    if (q.type === "SINGLE_CHOICE") {
      const chosen = mine.filter((a) => a.optionId !== null);
      return {
        ...base,
        answered: chosen.length,
        options: q.options.map((o) => ({ optionId: o.id, label: o.label, count: chosen.filter((a) => a.optionId === o.id).length })),
      };
    }

    if (q.type === "MULTIPLE_CHOICE") {
      // Counts respondents per option; `answered` = answers with at least one selection.
      const chosen = mine.filter((a) => (a.optionIds ?? []).length > 0);
      return {
        ...base,
        answered: chosen.length,
        options: q.options.map((o) => ({
          optionId: o.id,
          label: o.label,
          count: chosen.filter((a) => (a.optionIds ?? []).includes(o.id)).length,
        })),
      };
    }

    const texts = mine
      .filter((a) => a.textValue !== null && a.textValue !== "")
      .sort((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime())
      .map((a) => a.textValue as string);
    return { ...base, answered: texts.length, texts };
  });
}

/** Counts computed by the database (F-12 / NFR-05: GROUP BY instead of loading every answer). */
export interface SummaryAggregates {
  ratings: { questionId: number; value: number; count: number }[];
  choices: { questionId: number; optionId: number; count: number }[];
  /** MULTIPLE_CHOICE answers with at least one selection, per question */
  multiAnswered: { questionId: number; count: number }[];
  /** AnswerOption rows per option id */
  selections: { optionId: number; count: number }[];
  /** non-empty text answers, newest first */
  texts: { questionId: number; text: string }[];
}

/** Same output shape as buildSummary (F-06 contract), from pre-aggregated counts. */
export function summaryFromAggregates(questions: SummaryQuestion[], agg: SummaryAggregates) {
  const sel = new Map(agg.selections.map((s) => [s.optionId, s.count]));
  return questions.map((q) => {
    const base = { questionId: q.id, position: q.position, text: q.text, type: q.type };
    if (q.type === "RATING") {
      const distribution: Record<string, number> = { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 };
      let n = 0;
      let sum = 0;
      for (const r of agg.ratings.filter((x) => x.questionId === q.id)) {
        distribution[String(r.value)] += r.count;
        n += r.count;
        sum += r.value * r.count;
      }
      return { ...base, answered: n, average: n ? Math.round((sum / n) * 100) / 100 : null, distribution };
    }
    if (q.type === "SINGLE_CHOICE") {
      const mine = agg.choices.filter((c) => c.questionId === q.id);
      const count = (id: number) => mine.find((c) => c.optionId === id)?.count ?? 0;
      return {
        ...base,
        answered: mine.reduce((s, c) => s + c.count, 0),
        options: q.options.map((o) => ({ optionId: o.id, label: o.label, count: count(o.id) })),
      };
    }
    if (q.type === "MULTIPLE_CHOICE") {
      return {
        ...base,
        answered: agg.multiAnswered.find((m) => m.questionId === q.id)?.count ?? 0,
        options: q.options.map((o) => ({ optionId: o.id, label: o.label, count: sel.get(o.id) ?? 0 })),
      };
    }
    const texts = agg.texts.filter((t) => t.questionId === q.id && t.text !== "").map((t) => t.text);
    return { ...base, answered: texts.length, texts };
  });
}
