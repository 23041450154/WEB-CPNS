import type { ExamResult, Option, SectionConfig, SectionResult } from "./types.ts";

export const MAX_TKP_POINTS = 5;

type Answerable = { options: Option[]; answer: number | null };

export function isBest(q: Answerable, choice: number | null, code: string): boolean {
  if (choice === null) return false;
  if (code === "TKP") return q.options[choice]?.points === MAX_TKP_POINTS;
  return choice === q.answer;
}

export function pointsFor(
  q: Answerable,
  choice: number | null,
  section: Pick<SectionConfig, "code" | "correct" | "wrong">,
): number {
  if (choice === null) return 0;
  if (section.code === "TKP") return q.options[choice]?.points ?? 0;
  return choice === q.answer ? section.correct : section.wrong;
}

export function summarize(
  sections: SectionConfig[],
  items: { section: string; choice: number | null; points: number; best: boolean }[],
  endedBy: ExamResult["endedBy"],
): ExamResult {
  const results: SectionResult[] = sections.map((s) => {
    const own = items.filter((i) => i.section === s.code);
    const score = own.reduce((sum, i) => sum + i.points, 0);
    return {
      code: s.code,
      name: s.name,
      count: own.length,
      answered: own.filter((i) => i.choice !== null).length,
      correct: own.filter((i) => i.best).length,
      score,
      max: own.length * (s.code === "TKP" ? MAX_TKP_POINTS : s.correct),
      passing: s.passing,
      passed: s.passing === null ? null : score >= s.passing,
    };
  });
  const graded = results.filter((r) => r.passed !== null);
  return {
    sections: results,
    total: results.reduce((sum, r) => sum + r.score, 0),
    max: results.reduce((sum, r) => sum + r.max, 0),
    passed: graded.length ? graded.every((r) => r.passed) : null,
    endedBy,
  };
}
