import { InjectTransaction, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import { and, count, eq, gt, gte, ilike, inArray, lt, lte, ne, or } from "drizzle-orm";
import {
  categories,
  DrizzleTx,
  jobPosts,
  type PaymentType,
  proposals,
  savedJobPosts,
} from "../../db/schemas/index.js";
import { getToday } from "../../shared/index.js";

export interface FeedFilters {
  search?: string;
  categoryIds?: string[];
  paymentType?: PaymentType;
  minPrice?: number;
  maxPrice?: number;
  deadline?: "week" | "month" | "later";
  maxProposals?: number;
}

@Injectable()
export class JobPostsFeedRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  async findCandidates({
    userId,
    savedOnly,
    ...filters
  }: FeedFilters & { userId?: string; savedOnly: boolean }) {
    const today = getToday();
    const inWeek = today.add({ weeks: 1 });
    const inMonth = today.add({ months: 1 });

    return await this.db
      .select({
        id: jobPosts.id,
        categoryId: jobPosts.categoryId,
        skills: jobPosts.skills,
        paymentType: jobPosts.paymentType,
        price: jobPosts.price,
        deadline: jobPosts.deadline,
        publishedAt: jobPosts.publishedAt,
      })
      .from(jobPosts)
      .leftJoin(proposals, eq(proposals.jobPostId, jobPosts.id))
      .where(
        and(
          eq(jobPosts.status, "posted"),
          gte(jobPosts.deadline, today),
          userId ? ne(jobPosts.authorId, userId) : undefined,
          savedOnly && userId
            ? inArray(
                jobPosts.id,
                this.db
                  .select({ id: savedJobPosts.jobPostId })
                  .from(savedJobPosts)
                  .where(eq(savedJobPosts.userId, userId)),
              )
            : undefined,
          filters.search
            ? or(
                ilike(jobPosts.title, `%${filters.search}%`),
                ilike(jobPosts.description, `%${filters.search}%`),
              )
            : undefined,
          filters.categoryIds ? inArray(jobPosts.categoryId, filters.categoryIds) : undefined,
          filters.paymentType ? eq(jobPosts.paymentType, filters.paymentType) : undefined,
          filters.minPrice ? gte(jobPosts.price, filters.minPrice) : undefined,
          filters.maxPrice ? lte(jobPosts.price, filters.maxPrice) : undefined,
          filters.deadline === "week" ? lte(jobPosts.deadline, inWeek) : undefined,
          filters.deadline === "month" ? lte(jobPosts.deadline, inMonth) : undefined,
          filters.deadline === "later" ? gt(jobPosts.deadline, inMonth) : undefined,
        ),
      )
      .groupBy(jobPosts.id)
      .having(filters.maxProposals ? lt(count(proposals.id), filters.maxProposals) : undefined);
  }

  async findCards(ids: string[]) {
    return await this.db
      .select({
        id: jobPosts.id,
        title: jobPosts.title,
        description: jobPosts.description,
        category: categories.name,
        skills: jobPosts.skills,
        paymentType: jobPosts.paymentType,
        price: jobPosts.price,
        currency: jobPosts.currency,
        deadline: jobPosts.deadline,
        publishedAt: jobPosts.publishedAt,
        proposalsCount: count(proposals.id),
      })
      .from(jobPosts)
      .innerJoin(categories, eq(categories.id, jobPosts.categoryId))
      .leftJoin(proposals, eq(proposals.jobPostId, jobPosts.id))
      .where(inArray(jobPosts.id, ids))
      .groupBy(jobPosts.id, categories.id);
  }
}
