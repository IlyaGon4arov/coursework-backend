import type { MatchingConfig } from "../../configs/index.js";
import type { PaymentType } from "../../db/schemas/index.js";

const MAX_MARK = 5;
const RATING_SCORE_WITHOUT_REVIEWS = 0.6;

export interface MatchExecutor {
  userId: string;
  skills: string[];
  categoryIds: string[];
  rate: number;
  rating: number | null;
  medianPrices: Map<string, number>;
}

export interface MatchJobPost {
  categoryId: string;
  skills: string[];
  paymentType: PaymentType;
  price: number;
}

export function calculateMatch(
  jobPost: MatchJobPost,
  executor: MatchExecutor,
  weights: MatchingConfig["weights"],
): number {
  const score =
    weights.skills * getSkillsScore(jobPost, executor) +
    weights.category * getCategoryScore(jobPost, executor) +
    weights.budget * getBudgetScore(jobPost, executor) +
    weights.rating * getRatingScore(executor);

  return Math.round(score * 100);
}

function getSkillsScore(jobPost: MatchJobPost, executor: MatchExecutor): number {
  if (jobPost.skills.length === 0) {
    return 1;
  }
  const executorSkills = new Set(executor.skills.map((skill) => skill.toLowerCase()));
  const matched = jobPost.skills.filter((skill) => executorSkills.has(skill.toLowerCase()));
  return matched.length / jobPost.skills.length;
}

function getCategoryScore(jobPost: MatchJobPost, executor: MatchExecutor): number {
  return executor.categoryIds.includes(jobPost.categoryId) ? 1 : 0;
}

function getBudgetScore(jobPost: MatchJobPost, executor: MatchExecutor): number {
  const expectedPrice =
    jobPost.paymentType === "per_hour"
      ? executor.rate
      : executor.medianPrices.get(jobPost.categoryId);

  return expectedPrice === undefined ? 1 : Math.min(jobPost.price / expectedPrice, 1);
}

function getRatingScore(executor: MatchExecutor): number {
  return executor.rating === null ? RATING_SCORE_WITHOUT_REVIEWS : executor.rating / MAX_MARK;
}
