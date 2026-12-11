import { Transactional } from "@nestjs-cls/transactional";
import { InjectQueue } from "@nestjs/bullmq";
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Queue } from "bullmq";
import type { JobPostStatus } from "../../db/schemas/index.js";
import type { Pagination } from "../../shared/index.js";
import { FilesService } from "../files/index.js";
import { MatchingService } from "../matching/index.js";
import { NotificationsService } from "../notifications/index.js";
import { PaymentsService, PayoutsService } from "../payments/index.js";
import { JobPostsRepository, type JobPostData } from "./job-posts.repository.js";
import { RECOMMENDATIONS_QUEUE } from "./recommendations.processor.js";

interface Actor {
  id: string;
  userId: string;
}

@Injectable()
export class JobPostsService {
  constructor(
    private readonly jobPostsRepository: JobPostsRepository,
    private readonly filesService: FilesService,
    private readonly matchingService: MatchingService,
    private readonly notificationsService: NotificationsService,
    private readonly paymentsService: PaymentsService,
    private readonly payoutsService: PayoutsService,
    @InjectQueue(RECOMMENDATIONS_QUEUE) private readonly recommendationsQueue: Queue,
  ) {}

  async create({
    userId,
    isDraft,
    ...data
  }: JobPostData & { userId: string; isDraft: boolean; attachmentIds: string[] }) {
    await this.filesService.assertOwned({
      ids: data.attachmentIds,
      userId,
      purpose: "job_attachment",
    });
    const id = await this.jobPostsRepository.create({
      ...data,
      authorId: userId,
      status: isDraft ? "draft" : "posted",
      publishedAt: isDraft ? null : Temporal.Now.instant(),
    });
    if (!isDraft) {
      await this.recommend(id);
    }
    return await this.getDetails({ id, userId });
  }

  async update({
    id,
    userId,
    ...data
  }: Partial<JobPostData> & Actor & { attachmentIds?: string[] }) {
    const jobPost = await this.getOwned({ id, userId });
    if (jobPost.status !== "draft" && jobPost.status !== "posted") {
      throw new ConflictException("Job post can be edited only before an executor is chosen");
    }
    await this.filesService.assertOwned({
      ids: data.attachmentIds ?? [],
      userId,
      purpose: "job_attachment",
    });
    await this.jobPostsRepository.update({ id, ...data });
    return await this.getDetails({ id, userId });
  }

  async delete({ id, userId }: Actor) {
    await this.getOwned({ id, userId });
    const isDeleted = await this.jobPostsRepository.deleteUnassigned(id);
    if (!isDeleted) {
      throw new ConflictException("Job post can be deleted only before an executor is chosen");
    }
  }

  async getById(id: string) {
    const jobPost = await this.jobPostsRepository.findById(id);
    if (!jobPost) {
      throw new NotFoundException("Job post is not found");
    }
    return jobPost;
  }

  async getOwned({ id, userId }: Actor) {
    const jobPost = await this.getById(id);
    if (jobPost.authorId !== userId) {
      throw new ForbiddenException("Only the author can manage the job post");
    }
    return jobPost;
  }

  async getDetails({ id, userId }: { id: string; userId?: string }) {
    const jobPost = await this.getById(id);
    await this.assertVisible({ jobPost, userId });

    if (userId !== jobPost.authorId) {
      await this.jobPostsRepository.incrementViews(id);
    }
    const executor =
      userId && userId !== jobPost.authorId
        ? await this.matchingService.findExecutor(userId)
        : undefined;

    return {
      ...jobPost,
      attachments: await this.jobPostsRepository.findAttachments(id),
      proposals: await this.jobPostsRepository.getProposalsSummary(id),
      customerStatistics: await this.jobPostsRepository.getCustomerStatistics(jobPost.authorId),
      isSaved: userId ? await this.jobPostsRepository.isSaved({ userId, jobPostId: id }) : false,
      match: executor ? this.matchingService.calculate(jobPost, executor) : null,
    };
  }

  async findMine({ userId, ...input }: Pagination & { userId: string; status?: JobPostStatus }) {
    return await this.jobPostsRepository.findByAuthor({ authorId: userId, ...input });
  }

  async publish({ id, userId }: Actor) {
    await this.getOwned({ id, userId });
    await this.changeStatus({ id, from: ["draft"], to: "posted" });
    await this.recommend(id);
    return await this.getDetails({ id, userId });
  }

  async start(id: string) {
    await this.changeStatus({ id, from: ["posted"], to: "in_progress" });
  }

  async submit({ id, userId, hours }: Actor & { hours?: number }) {
    const jobPost = await this.getById(id);
    if (jobPost.executorId !== userId) {
      throw new ForbiddenException("Only the chosen executor can submit the job");
    }
    const isInvoiceIssued = await this.sendToReview({ id, hours });
    await this.notifyStatus({
      userIds: [jobPost.authorId],
      jobPostId: id,
      title: "Роботу здано на перевірку",
      message: `Виконавець здав роботу за замовленням «${jobPost.title}»`,
    });
    if (isInvoiceIssued) {
      await this.paymentsService.notifyIssued(id);
    }
    return await this.getDetails({ id, userId });
  }

  async requestChanges({ id, userId }: Actor) {
    const jobPost = await this.getOwned({ id, userId });
    await this.changeStatus({ id, from: ["in_review"], to: "in_progress" });
    await this.notifyStatus({
      userIds: [jobPost.executorId!],
      jobPostId: id,
      title: "Замовлення повернуто в роботу",
      message: `Замовник просить доопрацювати замовлення «${jobPost.title}»`,
    });
    return await this.getDetails({ id, userId });
  }

  async complete({ id, userId }: Actor) {
    const jobPost = await this.getOwned({ id, userId });
    const invoice = await this.finish(id);
    await this.notifyStatus({
      userIds: [jobPost.executorId!],
      jobPostId: id,
      title: "Замовлення завершено",
      message: `Замовник підтвердив виконання замовлення «${jobPost.title}»`,
    });
    if (invoice) {
      await this.payoutsService.send(invoice);
    }
    return await this.getDetails({ id, userId });
  }

  async save({ id, userId }: Actor) {
    const jobPost = await this.getById(id);
    await this.assertVisible({ jobPost, userId });
    await this.jobPostsRepository.save({ userId, jobPostId: id });
  }

  async unsave({ id, userId }: Actor) {
    await this.jobPostsRepository.unsave({ userId, jobPostId: id });
  }

  @Transactional()
  private async sendToReview({ id, hours }: { id: string; hours?: number }) {
    await this.changeStatus({ id, from: ["in_progress"], to: "in_review" });
    return await this.paymentsService.issueForSubmitted({ jobPostId: id, hours });
  }

  @Transactional()
  private async finish(id: string) {
    await this.changeStatus({ id, from: ["in_review"], to: "completed" });
    return await this.paymentsService.release(id);
  }

  private async assertVisible({
    jobPost,
    userId,
  }: {
    jobPost: { id: string; authorId: string; status: JobPostStatus };
    userId?: string;
  }) {
    if (jobPost.status === "posted" || jobPost.authorId === userId) {
      return;
    }
    const proposerIds = await this.jobPostsRepository.findProposerIds(jobPost.id);
    if (!userId || !proposerIds.includes(userId)) {
      throw new NotFoundException("Job post is not found");
    }
  }

  private async changeStatus(input: { id: string; from: JobPostStatus[]; to: JobPostStatus }) {
    const changed = await this.jobPostsRepository.changeStatus(input);
    if (!changed) {
      throw new ConflictException(`Job post status must be ${input.from.join(" or ")}`);
    }
  }

  private async recommend(jobPostId: string) {
    await this.recommendationsQueue.add(
      "recommend",
      { jobPostId },
      { removeOnComplete: true, removeOnFail: true },
    );
  }

  private async notifyStatus({
    userIds,
    ...data
  }: {
    userIds: string[];
    jobPostId: string;
    title: string;
    message: string;
  }) {
    for (const userId of userIds) {
      await this.notificationsService.notify({ userId, type: "job_post_status_changed", ...data });
    }
  }
}
