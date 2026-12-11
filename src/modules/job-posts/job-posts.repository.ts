import { InjectTransaction, Transactional, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import { and, avg, count, desc, eq, inArray, isNotNull, ne, sql } from "drizzle-orm";
import {
  categories,
  DrizzleTx,
  files,
  jobPostAttachments,
  jobPosts,
  type JobPostStatus,
  type PaymentType,
  proposals,
  savedJobPosts,
} from "../../db/schemas/index.js";
import { getOffset, type Pagination } from "../../shared/index.js";

export interface JobPostData {
  title: string;
  description: string;
  categoryId: string;
  tasks: string[];
  skills: string[];
  paymentType: PaymentType;
  price: number;
  deadline: Temporal.PlainDate;
}

@Injectable()
export class JobPostsRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  @Transactional()
  async create({
    attachmentIds,
    ...data
  }: JobPostData & {
    authorId: string;
    status: JobPostStatus;
    publishedAt: Temporal.Instant | null;
    attachmentIds: string[];
  }) {
    const result = await this.db.insert(jobPosts).values(data).returning({ id: jobPosts.id });
    const { id } = result[0]!;
    await this.createAttachments({ id, attachmentIds });
    return id;
  }

  @Transactional()
  async update({
    id,
    attachmentIds,
    ...data
  }: Partial<JobPostData> & { id: string; attachmentIds?: string[] }) {
    await this.db.update(jobPosts).set(data).where(eq(jobPosts.id, id));
    if (attachmentIds) {
      await this.db.delete(jobPostAttachments).where(eq(jobPostAttachments.jobPostId, id));
      await this.createAttachments({ id, attachmentIds });
    }
  }

  async changeStatus({ id, from, to }: { id: string; from: JobPostStatus[]; to: JobPostStatus }) {
    const now = Temporal.Now.instant();
    const result = await this.db
      .update(jobPosts)
      .set({
        status: to,
        publishedAt: to === "posted" ? now : undefined,
        completedAt: to === "completed" ? now : undefined,
      })
      .where(and(eq(jobPosts.id, id), inArray(jobPosts.status, from)))
      .returning({ id: jobPosts.id });
    return result[0];
  }

  async incrementViews(id: string) {
    await this.db
      .update(jobPosts)
      .set({ viewsCount: sql`${jobPosts.viewsCount} + 1` })
      .where(eq(jobPosts.id, id));
  }

  async deleteUnassigned(id: string) {
    const result = await this.db
      .delete(jobPosts)
      .where(and(eq(jobPosts.id, id), inArray(jobPosts.status, ["draft", "posted"])))
      .returning({ id: jobPosts.id });
    return result.length > 0;
  }

  async findById(id: string) {
    const result = await this.db
      .select({
        id: jobPosts.id,
        authorId: jobPosts.authorId,
        executorId: proposals.userId,
        title: jobPosts.title,
        description: jobPosts.description,
        categoryId: jobPosts.categoryId,
        category: categories.name,
        tasks: jobPosts.tasks,
        skills: jobPosts.skills,
        status: jobPosts.status,
        paymentType: jobPosts.paymentType,
        price: jobPosts.price,
        currency: jobPosts.currency,
        deadline: jobPosts.deadline,
        viewsCount: jobPosts.viewsCount,
        createdAt: jobPosts.createdAt,
        publishedAt: jobPosts.publishedAt,
        completedAt: jobPosts.completedAt,
      })
      .from(jobPosts)
      .innerJoin(categories, eq(categories.id, jobPosts.categoryId))
      .leftJoin(
        proposals,
        and(eq(proposals.jobPostId, jobPosts.id), isNotNull(proposals.acceptedAt)),
      )
      .where(eq(jobPosts.id, id));
    return result[0];
  }

  async findByAuthor({
    authorId,
    status,
    page,
    limit,
  }: Pagination & { authorId: string; status?: JobPostStatus }) {
    const where = and(
      eq(jobPosts.authorId, authorId),
      status ? eq(jobPosts.status, status) : undefined,
    );
    const items = await this.db
      .select({
        id: jobPosts.id,
        title: jobPosts.title,
        description: jobPosts.description,
        category: categories.name,
        skills: jobPosts.skills,
        status: jobPosts.status,
        paymentType: jobPosts.paymentType,
        price: jobPosts.price,
        currency: jobPosts.currency,
        deadline: jobPosts.deadline,
        createdAt: jobPosts.createdAt,
        publishedAt: jobPosts.publishedAt,
        proposalsCount: count(proposals.id),
      })
      .from(jobPosts)
      .innerJoin(categories, eq(categories.id, jobPosts.categoryId))
      .leftJoin(proposals, eq(proposals.jobPostId, jobPosts.id))
      .where(where)
      .groupBy(jobPosts.id, categories.id)
      .orderBy(desc(jobPosts.createdAt))
      .limit(limit)
      .offset(getOffset({ page, limit }));
    const total = await this.db.$count(jobPosts, where);
    return { items, total };
  }

  async findAttachments(id: string) {
    return await this.db
      .select({
        id: files.id,
        originalName: files.originalName,
        mimeType: files.mimeType,
        sizeBytes: files.sizeBytes,
      })
      .from(jobPostAttachments)
      .innerJoin(files, eq(files.id, jobPostAttachments.fileId))
      .where(eq(jobPostAttachments.jobPostId, id));
  }

  async getProposalsSummary(id: string) {
    const result = await this.db
      .select({ count: count(), averagePrice: avg(proposals.price).mapWith(Number) })
      .from(proposals)
      .where(eq(proposals.jobPostId, id));
    return result[0]!;
  }

  async findProposerIds(id: string) {
    const rows = await this.db
      .select({ userId: proposals.userId })
      .from(proposals)
      .where(eq(proposals.jobPostId, id));
    return rows.map((row) => row.userId);
  }

  async getCustomerStatistics(authorId: string) {
    const result = await this.db
      .select({
        jobPostsCount: count(),
        hiredCount: count(proposals.id),
      })
      .from(jobPosts)
      .leftJoin(
        proposals,
        and(eq(proposals.jobPostId, jobPosts.id), isNotNull(proposals.acceptedAt)),
      )
      .where(and(eq(jobPosts.authorId, authorId), ne(jobPosts.status, "draft")));
    return result[0]!;
  }

  async findInProgressByDeadline(deadline: Temporal.PlainDate) {
    return await this.db
      .select({ id: jobPosts.id, title: jobPosts.title, executorId: proposals.userId })
      .from(jobPosts)
      .innerJoin(
        proposals,
        and(eq(proposals.jobPostId, jobPosts.id), isNotNull(proposals.acceptedAt)),
      )
      .where(and(eq(jobPosts.status, "in_progress"), eq(jobPosts.deadline, deadline)));
  }

  async save({ userId, jobPostId }: { userId: string; jobPostId: string }) {
    await this.db.insert(savedJobPosts).values({ userId, jobPostId }).onConflictDoNothing();
  }

  async unsave({ userId, jobPostId }: { userId: string; jobPostId: string }) {
    await this.db
      .delete(savedJobPosts)
      .where(and(eq(savedJobPosts.userId, userId), eq(savedJobPosts.jobPostId, jobPostId)));
  }

  async isSaved({ userId, jobPostId }: { userId: string; jobPostId: string }) {
    const savedCount = await this.db.$count(
      savedJobPosts,
      and(eq(savedJobPosts.userId, userId), eq(savedJobPosts.jobPostId, jobPostId)),
    );
    return savedCount > 0;
  }

  private async createAttachments({ id, attachmentIds }: { id: string; attachmentIds: string[] }) {
    if (attachmentIds.length > 0) {
      await this.db
        .insert(jobPostAttachments)
        .values(attachmentIds.map((fileId) => ({ jobPostId: id, fileId })));
    }
  }
}
