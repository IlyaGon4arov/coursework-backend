import { InjectTransaction, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import { and, avg, eq, inArray, isNotNull, ne, sql } from "drizzle-orm";
import {
  DrizzleTx,
  executorProfiles,
  executorProfilesToCategories,
  jobPosts,
  proposals,
  reviews,
} from "../../db/schemas/index.js";

@Injectable()
export class MatchingRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  async findExecutors(userIds: string[]) {
    return await this.db
      .select({
        userId: executorProfiles.userId,
        skills: executorProfiles.skills,
        rate: executorProfiles.rate,
      })
      .from(executorProfiles)
      .where(and(inArray(executorProfiles.userId, userIds), isNotNull(executorProfiles.rate)));
  }

  async findExecutorIdsByCategory({
    categoryId,
    excludedUserId,
  }: {
    categoryId: string;
    excludedUserId: string;
  }) {
    const rows = await this.db
      .select({ userId: executorProfilesToCategories.executorUserId })
      .from(executorProfilesToCategories)
      .where(
        and(
          eq(executorProfilesToCategories.categoryId, categoryId),
          ne(executorProfilesToCategories.executorUserId, excludedUserId),
        ),
      );
    return rows.map((row) => row.userId);
  }

  async findCategories(userIds: string[]) {
    return await this.db
      .select({
        userId: executorProfilesToCategories.executorUserId,
        categoryId: executorProfilesToCategories.categoryId,
      })
      .from(executorProfilesToCategories)
      .where(inArray(executorProfilesToCategories.executorUserId, userIds));
  }

  async findRatings(userIds: string[]) {
    return await this.db
      .select({ userId: reviews.executorId, rating: avg(reviews.mark).mapWith(Number) })
      .from(reviews)
      .where(inArray(reviews.executorId, userIds))
      .groupBy(reviews.executorId);
  }

  async findMedianPrices(userIds: string[]) {
    return await this.db
      .select({
        userId: proposals.userId,
        categoryId: jobPosts.categoryId,
        price: sql<number>`percentile_cont(0.5) within group (order by ${proposals.price})`.mapWith(
          Number,
        ),
      })
      .from(proposals)
      .innerJoin(jobPosts, eq(jobPosts.id, proposals.jobPostId))
      .where(
        and(
          inArray(proposals.userId, userIds),
          isNotNull(proposals.acceptedAt),
          eq(jobPosts.status, "completed"),
          eq(jobPosts.paymentType, "fixed"),
        ),
      )
      .groupBy(proposals.userId, jobPosts.categoryId);
  }
}
