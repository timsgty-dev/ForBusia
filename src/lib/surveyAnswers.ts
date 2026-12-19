import type { SupabaseClient } from "@supabase/supabase-js";
import type { SurveyAnswer } from "../config/survey";
import { surveyAnswersKey as answersKey } from "../storage/surveyLocal";
import { isClockMoved } from "./authorClock";

export type SavedSurveyAnswer = {
  id?: string;
  respondent_id: string;
  day: number;
  question_id: string;
  answer: SurveyAnswer;
  created_at: string;
  synced?: boolean;
};

const respondentKey = "kotik.survey.respondent.v1";
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isRemoteSurveyConfigured = Boolean(supabaseUrl && publishableKey);

let client: Promise<SupabaseClient> | null = null;

/** The database; its big library is fetched only for the survey. Null when it is not set up. */
export async function getSupabase(): Promise<SupabaseClient | null> {
  if (!supabaseUrl || !publishableKey) return null;
  client ??= import("@supabase/supabase-js").then((m) => m.createClient(supabaseUrl, publishableKey));
  try {
    return await client;
  } catch (error) {
    // no connection: the next call tries again
    client = null;
    throw error;
  }
}

/** Called ahead, so that the first answer is saved without a wait. */
export function preloadSupabase() {
  getSupabase().catch(() => null);
}

export function getRespondentId(): string {
  const existing = localStorage.getItem(respondentKey);
  if (existing) return existing;

  const respondentId = crypto.randomUUID();
  localStorage.setItem(respondentKey, respondentId);
  return respondentId;
}

export function getLocalSurveyAnswers(): SavedSurveyAnswer[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(answersKey) ?? "[]");
    return Array.isArray(parsed) ? (parsed as SavedSurveyAnswer[]) : [];
  } catch {
    return [];
  }
}

export async function saveSurveyAnswer(
  day: number,
  questionId: string,
  answer: SurveyAnswer,
): Promise<void> {
  // an answer given on a tried-out day must not get among the real ones
  const remote = isClockMoved() ? null : await getSupabase();
  const record: SavedSurveyAnswer = {
    respondent_id: getRespondentId(),
    day,
    question_id: questionId,
    answer,
    created_at: new Date().toISOString(),
    synced: remote !== null,
  };

  if (remote) {
    const remoteRecord = {
      respondent_id: record.respondent_id,
      day: record.day,
      question_id: record.question_id,
      answer: record.answer,
      created_at: record.created_at,
    };
    const { error } = await remote.from("survey_answers").insert(remoteRecord);
    if (error) throw error;
  }

  const answers = getLocalSurveyAnswers().filter((item) => item.day !== day);
  localStorage.setItem(answersKey, JSON.stringify([...answers, record]));
}

export async function loadAllSurveyAnswers(): Promise<SavedSurveyAnswer[]> {
  const supabase = await getSupabase();
  if (!supabase) return getLocalSurveyAnswers();

  const { data, error } = await supabase
    .from("survey_answers")
    .select("id, respondent_id, day, question_id, answer, created_at")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []) as SavedSurveyAnswer[];
}
