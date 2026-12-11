/** Survey answers kept on this device; no network, safe for any screen. */
export const surveyAnswersKey = "kotik.survey.answers.v1";

/** Survey days answered on this device. */
export function answeredSurveyDays(): Set<number> {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(surveyAnswersKey) ?? "[]",
    );
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.map((answer) => Number(answer?.day)));
  } catch {
    return new Set();
  }
}
