import { InjectTransaction, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import { and, desc, eq } from "drizzle-orm";
import { DrizzleTx, jobPosts, reviews } from "../../db/schemas/index.js";
import { getOffset, type Pagination } from "../../shared/index.js";

export interface ReviewData {
  mark: number;
  qualityMark: number;
  deadlinesMark: number;
  communicationMark: number;
  message: string | null;
  isPublic: boolean;
}

@Injectable()
export class ReviewsRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  async create(data: ReviewData & { jobPostId: string; authorId: string; executorId: string }) {
    const result = await this.db
      .insert(reviews)
      .values(data)
      .onConflictDoNothing({ target: reviews.jobPostId })
      .returning({ id: reviews.id });
    return result[0]?.id;
  }

  async findByJobPost(jobPostId: string) {
    const result = await this.selectReviews().where(eq(reviews.jobPostId, jobPostId));
    return result[0];
  }

  async findPublicByExecutor({ executorId, page, limit }: Pagination & { executorId: string }) {
    const where = and(eq(reviews.executorId, executorId), eq(reviews.isPublic, true));
    const items = await this.selectReviews()
      .where(where)
      .orderBy(desc(reviews.createdAt))
      .limit(limit)
      .offset(getOffset({ page, limit }));
    const total = await this.db.$count(reviews, where);
    return { items, total };
  }

  private selectReviews() {
    return this.db
      .select({
        id: reviews.id,
        authorId: reviews.authorId,
        executorId: reviews.executorId,
        jobPostTitle: jobPosts.title,
        mark: reviews.mark,
        qualityMark: reviews.qualityMark,
        deadlinesMark: reviews.deadlinesMark,
        communicationMark: reviews.communicationMark,
        message: reviews.message,
        isPublic: reviews.isPublic,
        createdAt: reviews.createdAt,
      })
      .from(reviews)
      .leftJoin(jobPosts, eq(jobPosts.id, reviews.jobPostId))
      .$dynamic();
  }
}
