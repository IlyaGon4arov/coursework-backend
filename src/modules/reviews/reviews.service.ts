import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import type { Pagination } from "../../shared/index.js";
import { UserCardsService } from "../accounts/index.js";
import { JobPostsService } from "../job-posts/index.js";
import { NotificationsService } from "../notifications/index.js";
import { ReviewsRepository, type ReviewData } from "./reviews.repository.js";

type ReviewRow = NonNullable<Awaited<ReturnType<ReviewsRepository["findByJobPost"]>>>;

@Injectable()
export class ReviewsService {
  constructor(
    private readonly reviewsRepository: ReviewsRepository,
    private readonly userCardsService: UserCardsService,
    private readonly jobPostsService: JobPostsService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create({ jobPostId, userId, ...data }: ReviewData & { jobPostId: string; userId: string }) {
    const jobPost = await this.jobPostsService.getOwned({ id: jobPostId, userId });
    if (jobPost.status !== "completed" || !jobPost.executorId) {
      throw new ConflictException("Job post status must be completed");
    }
    const reviewId = await this.reviewsRepository.create({
      ...data,
      jobPostId,
      authorId: userId,
      executorId: jobPost.executorId,
    });
    if (!reviewId) {
      throw new ConflictException("Review already exists");
    }
    await this.notificationsService.notify({
      userId: jobPost.executorId,
      type: "new_review",
      title: "Новий відгук",
      message: `Замовник залишив відгук за замовленням «${jobPost.title}»`,
      reviewId,
    });
    return await this.getByJobPost({ jobPostId, userId });
  }

  async getByJobPost({ jobPostId, userId }: { jobPostId: string; userId: string }) {
    const review = await this.reviewsRepository.findByJobPost(jobPostId);
    const isParticipant = review?.authorId === userId || review?.executorId === userId;
    if (!review || (!review.isPublic && !isParticipant)) {
      throw new NotFoundException("Review is not found");
    }
    return (await this.withAuthors([review]))[0]!;
  }

  async findPublicByExecutor(input: Pagination & { executorId: string }) {
    const { items, total } = await this.reviewsRepository.findPublicByExecutor(input);
    return { items: await this.withAuthors(items), total };
  }

  private async withAuthors(rows: ReviewRow[]) {
    const authors = await this.userCardsService.findByIds(
      rows.flatMap(({ authorId }) => authorId ?? []),
    );
    return rows.map(({ authorId, executorId: _executorId, ...review }) => ({
      ...review,
      author: (authorId && authors.get(authorId)) || null,
    }));
  }
}
