import { InjectTransaction, Transactional, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import { and, asc, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import {
  categories,
  DrizzleTx,
  jobPosts,
  portfolioWorks,
  proposalPinnedWorks,
  proposals,
} from "../../db/schemas/index.js";
import { getOffset, type Pagination } from "../../shared/index.js";

export interface ProposalData {
  price: number;
  executionDays: number;
  message: string;
}

const accepted = alias(proposals, "accepted_proposals");

@Injectable()
export class ProposalsRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  @Transactional()
  async create({
    portfolioWorkIds,
    ...data
  }: ProposalData & { userId: string; jobPostId: string; portfolioWorkIds: string[] }) {
    const result = await this.db
      .insert(proposals)
      .values(data)
      .onConflictDoNothing({ target: [proposals.userId, proposals.jobPostId] })
      .returning({ id: proposals.id });
    const id = result[0]?.id;
    if (id && portfolioWorkIds.length > 0) {
      await this.db
        .insert(proposalPinnedWorks)
        .values(portfolioWorkIds.map((portfolioWorkId) => ({ proposalId: id, portfolioWorkId })));
    }
    return id;
  }

  async findById(id: string) {
    const result = await this.db
      .select({ id: proposals.id, userId: proposals.userId, jobPostId: proposals.jobPostId })
      .from(proposals)
      .where(eq(proposals.id, id));
    return result[0];
  }

  async exists({ userId, jobPostId }: { userId: string; jobPostId: string }) {
    const total = await this.db.$count(
      proposals,
      and(eq(proposals.userId, userId), eq(proposals.jobPostId, jobPostId)),
    );
    return total > 0;
  }

  async findByJobPost({
    jobPostId,
    favoritesOnly,
  }: {
    jobPostId: string;
    favoritesOnly?: boolean;
  }) {
    return await this.db
      .select({
        id: proposals.id,
        userId: proposals.userId,
        jobPostId: proposals.jobPostId,
        price: proposals.price,
        currency: proposals.currency,
        executionDays: proposals.executionDays,
        message: proposals.message,
        markedAsFavoriteAt: proposals.markedAsFavoriteAt,
        acceptedAt: proposals.acceptedAt,
        createdAt: proposals.createdAt,
      })
      .from(proposals)
      .where(
        and(
          eq(proposals.jobPostId, jobPostId),
          favoritesOnly ? isNotNull(proposals.markedAsFavoriteAt) : undefined,
        ),
      )
      .orderBy(asc(proposals.createdAt));
  }

  async findPinnedWorks(proposalIds: string[]) {
    return await this.db
      .select({
        proposalId: proposalPinnedWorks.proposalId,
        work: {
          id: portfolioWorks.id,
          title: portfolioWorks.title,
          imageId: portfolioWorks.imageId,
          link: portfolioWorks.link,
          createdAt: portfolioWorks.createdAt,
        },
        category: { id: categories.id, name: categories.name },
      })
      .from(proposalPinnedWorks)
      .innerJoin(portfolioWorks, eq(portfolioWorks.id, proposalPinnedWorks.portfolioWorkId))
      .leftJoin(categories, eq(categories.id, portfolioWorks.categoryId))
      .where(inArray(proposalPinnedWorks.proposalId, proposalIds));
  }

  async findByUser({
    userId,
    jobPostId,
    page,
    limit,
  }: Pagination & { userId: string; jobPostId?: string }) {
    const where = and(
      eq(proposals.userId, userId),
      jobPostId ? eq(proposals.jobPostId, jobPostId) : undefined,
    );
    const items = await this.db
      .select({
        id: proposals.id,
        price: proposals.price,
        currency: proposals.currency,
        executionDays: proposals.executionDays,
        message: proposals.message,
        acceptedAt: proposals.acceptedAt,
        createdAt: proposals.createdAt,
        jobPost: {
          id: jobPosts.id,
          title: jobPosts.title,
          status: jobPosts.status,
          price: jobPosts.price,
          currency: jobPosts.currency,
          paymentType: jobPosts.paymentType,
          deadline: jobPosts.deadline,
        },
        executorId: accepted.userId,
      })
      .from(proposals)
      .innerJoin(jobPosts, eq(jobPosts.id, proposals.jobPostId))
      .leftJoin(
        accepted,
        and(eq(accepted.jobPostId, proposals.jobPostId), isNotNull(accepted.acceptedAt)),
      )
      .where(where)
      .orderBy(desc(proposals.createdAt))
      .limit(limit)
      .offset(getOffset({ page, limit }));
    const total = await this.db.$count(proposals, where);
    return {
      items: items.map(({ executorId, jobPost, ...proposal }) => ({
        ...proposal,
        jobPost: { ...jobPost, executorId },
      })),
      total,
    };
  }

  async accept(id: string) {
    await this.db
      .update(proposals)
      .set({ acceptedAt: Temporal.Now.instant() })
      .where(eq(proposals.id, id));
  }

  async setFavorite({ id, isFavorite }: { id: string; isFavorite: boolean }) {
    await this.db
      .update(proposals)
      .set({ markedAsFavoriteAt: isFavorite ? Temporal.Now.instant() : null })
      .where(eq(proposals.id, id));
  }
}
