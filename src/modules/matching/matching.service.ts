import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { matchingConfig, type MatchingConfig } from "../../configs/index.js";
import { calculateMatch, type MatchExecutor, type MatchJobPost } from "./calculate-match.util.js";
import { MatchingRepository } from "./matching.repository.js";

@Injectable()
export class MatchingService {
  private readonly config: MatchingConfig;

  constructor(
    private readonly matchingRepository: MatchingRepository,
    config: ConfigService,
  ) {
    this.config = matchingConfig(config);
  }

  calculate(jobPost: MatchJobPost, executor: MatchExecutor): number {
    return calculateMatch(jobPost, executor, this.config.weights);
  }

  isShownInFeed(match: number): boolean {
    return match >= this.config.feedThreshold;
  }

  async findExecutor(userId: string): Promise<MatchExecutor | undefined> {
    return (await this.findExecutors([userId])).get(userId);
  }

  async findExecutors(userIds: string[]): Promise<Map<string, MatchExecutor>> {
    const result = new Map<string, MatchExecutor>();
    if (userIds.length === 0) {
      return result;
    }

    const executors = await this.matchingRepository.findExecutors(userIds);
    const categories = await this.matchingRepository.findCategories(userIds);
    const ratings = await this.matchingRepository.findRatings(userIds);
    const medianPrices = await this.matchingRepository.findMedianPrices(userIds);

    for (const { userId, skills, rate } of executors) {
      result.set(userId, {
        userId,
        skills,
        rate: rate!,
        categoryIds: categories.filter((row) => row.userId === userId).map((row) => row.categoryId),
        rating: ratings.find((row) => row.userId === userId)?.rating ?? null,
        medianPrices: new Map(
          medianPrices
            .filter((row) => row.userId === userId)
            .map((row) => [row.categoryId, row.price]),
        ),
      });
    }
    return result;
  }

  async findRecommendedExecutors(jobPost: MatchJobPost & { authorId: string }) {
    const userIds = await this.matchingRepository.findExecutorIdsByCategory({
      categoryId: jobPost.categoryId,
      excludedUserId: jobPost.authorId,
    });
    const executors = await this.findExecutors(userIds);

    return [...executors.values()]
      .map((executor) => ({
        userId: executor.userId,
        match: this.calculate(jobPost, executor),
      }))
      .filter(({ match }) => match >= this.config.recommendationThreshold);
  }
}
