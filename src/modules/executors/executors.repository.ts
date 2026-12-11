import { InjectTransaction, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import {
  and,
  asc,
  avg,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNotNull,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import {
  categories,
  cities,
  DrizzleTx,
  executorProfiles,
  executorProfilesToCategories,
  humanProfiles,
  jobPosts,
  legalEntityProfiles,
  profiles,
  proposals,
  reviews,
  specializations,
  users,
} from "../../db/schemas/index.js";
import { getOffset, type Pagination } from "../../shared/index.js";
import { isUserOnline, userName } from "../accounts/user-card.fields.js";

export type ExecutorsSort = "rating" | "price_asc" | "price_desc" | "completed";

export interface ExecutorsFilters {
  search?: string;
  categoryIds?: string[];
  minRating?: number;
  minRate?: number;
  maxRate?: number;
  isOnline?: boolean;
  isVerified?: boolean;
}

@Injectable()
export class ExecutorsRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  async findMany({
    page,
    limit,
    sort,
    ...filters
  }: ExecutorsFilters & Pagination & { sort: ExecutorsSort }) {
    const { query, ratings, completed } = this.selectExecutors();
    const pattern = `%${filters.search}%`;
    const where = and(
      isNotNull(executorProfiles.rate),
      filters.search
        ? or(
            ilike(userName, pattern),
            ilike(specializations.name, pattern),
            ilike(profiles.description, pattern),
            sql`array_to_string(${executorProfiles.skills}, ' ') ilike ${pattern}`,
          )
        : undefined,
      filters.categoryIds
        ? inArray(
            executorProfiles.userId,
            this.db
              .select({ userId: executorProfilesToCategories.executorUserId })
              .from(executorProfilesToCategories)
              .where(inArray(executorProfilesToCategories.categoryId, filters.categoryIds)),
          )
        : undefined,
      filters.minRating ? gte(ratings.rating, filters.minRating) : undefined,
      filters.minRate ? gte(executorProfiles.rate, filters.minRate) : undefined,
      filters.maxRate ? lte(executorProfiles.rate, filters.maxRate) : undefined,
      filters.isOnline ? isUserOnline : undefined,
      filters.isVerified ? isNotNull(executorProfiles.verifiedAt) : undefined,
    );
    const order: Record<ExecutorsSort, SQL[]> = {
      rating: [sql`${ratings.rating} desc nulls last`, sql`${ratings.count} desc nulls last`],
      price_asc: [asc(executorProfiles.rate)],
      price_desc: [desc(executorProfiles.rate)],
      completed: [sql`${completed.count} desc nulls last`],
    };

    const items = await query
      .where(where)
      .orderBy(...order[sort], asc(executorProfiles.userId))
      .limit(limit)
      .offset(getOffset({ page, limit }));
    const matched = this.selectExecutors().query.where(where).as("matched");
    const total = await this.db.select({ count: count() }).from(matched);
    return { items, total: total[0]!.count };
  }

  async findByIds(userIds: string[]) {
    return await this.selectExecutors().query.where(
      and(inArray(executorProfiles.userId, userIds), isNotNull(executorProfiles.rate)),
    );
  }

  async findDetails(userId: string) {
    const profile = await this.db
      .select({ createdAt: profiles.createdAt })
      .from(profiles)
      .where(eq(profiles.userId, userId));
    const executorCategories = await this.db
      .select({ id: categories.id, name: categories.name })
      .from(executorProfilesToCategories)
      .innerJoin(categories, eq(categories.id, executorProfilesToCategories.categoryId))
      .where(eq(executorProfilesToCategories.executorUserId, userId))
      .orderBy(asc(categories.name));
    return { createdAt: profile[0]!.createdAt, categories: executorCategories };
  }

  private selectExecutors() {
    const ratings = this.db
      .select({
        executorId: reviews.executorId,
        rating: avg(reviews.mark).mapWith(Number).as("rating"),
        count: count().as("reviews_count"),
      })
      .from(reviews)
      .groupBy(reviews.executorId)
      .as("ratings");
    const completed = this.db
      .select({ userId: proposals.userId, count: count().as("completed_count") })
      .from(proposals)
      .innerJoin(jobPosts, eq(jobPosts.id, proposals.jobPostId))
      .where(and(isNotNull(proposals.acceptedAt), eq(jobPosts.status, "completed")))
      .groupBy(proposals.userId)
      .as("completed");

    const query = this.db
      .select({
        userId: executorProfiles.userId,
        name: userName.as("full_name"),
        avatarId: profiles.avatarId,
        city: sql<string | null>`${cities.name}`.as("city_name"),
        isOnline: isUserOnline.as("is_online"),
        specialization: sql<string | null>`${specializations.name}`.as("specialization_name"),
        description: profiles.description,
        rate: sql<number>`${executorProfiles.rate}`.mapWith(Number).as("hourly_rate"),
        currency: executorProfiles.currency,
        skills: executorProfiles.skills,
        rating: ratings.rating,
        reviewsCount: sql<number>`coalesce(${ratings.count}, 0)`
          .mapWith(Number)
          .as("total_reviews"),
        completedJobPostsCount: sql<number>`coalesce(${completed.count}, 0)`
          .mapWith(Number)
          .as("total_completed"),
        isVerified: sql<boolean>`${executorProfiles.verifiedAt} is not null`.as("is_verified"),
      })
      .from(executorProfiles)
      .innerJoin(profiles, eq(profiles.userId, executorProfiles.userId))
      .innerJoin(users, eq(users.id, executorProfiles.userId))
      .leftJoin(humanProfiles, eq(humanProfiles.userId, executorProfiles.userId))
      .leftJoin(legalEntityProfiles, eq(legalEntityProfiles.userId, executorProfiles.userId))
      .leftJoin(cities, eq(cities.id, profiles.cityId))
      .leftJoin(specializations, eq(specializations.id, executorProfiles.specializationId))
      .leftJoin(ratings, eq(ratings.executorId, executorProfiles.userId))
      .leftJoin(completed, eq(completed.userId, executorProfiles.userId))
      .$dynamic();
    return { query, ratings, completed };
  }
}
