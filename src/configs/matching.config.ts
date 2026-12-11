import { ConfigService } from "@nestjs/config";

export interface MatchingConfig {
  weights: {
    skills: number;
    category: number;
    budget: number;
    rating: number;
  };
  feedThreshold: number;
  recommendationThreshold: number;
}

export function matchingConfig(config: ConfigService): MatchingConfig {
  const getNumber = (key: string, defaultValue: number) => Number(config.get(key, defaultValue));

  const weights = {
    skills: getNumber("MATCHING_WEIGHT_SKILLS", 0.4),
    category: getNumber("MATCHING_WEIGHT_CATEGORY", 0.2),
    budget: getNumber("MATCHING_WEIGHT_BUDGET", 0.2),
    rating: getNumber("MATCHING_WEIGHT_RATING", 0.2),
  };
  const sum = weights.skills + weights.category + weights.budget + weights.rating;
  if (!(Math.abs(sum - 1) < 0.001)) {
    throw new Error("Sum of matching weights must be equal to 1");
  }

  return {
    weights,
    feedThreshold: getNumber("MATCHING_FEED_THRESHOLD", 30),
    recommendationThreshold: getNumber("MATCHING_RECOMMENDATION_THRESHOLD", 70),
  };
}
