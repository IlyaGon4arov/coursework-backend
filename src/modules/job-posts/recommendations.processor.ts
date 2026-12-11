import { Processor, WorkerHost } from "@nestjs/bullmq";
import type { Job } from "bullmq";
import { MatchingService } from "../matching/index.js";
import { NotificationsService } from "../notifications/index.js";
import { JobPostsRepository } from "./job-posts.repository.js";

export const RECOMMENDATIONS_QUEUE = "recommendations";

@Processor(RECOMMENDATIONS_QUEUE)
export class RecommendationsProcessor extends WorkerHost {
  constructor(
    private readonly jobPostsRepository: JobPostsRepository,
    private readonly matchingService: MatchingService,
    private readonly notificationsService: NotificationsService,
  ) {
    super();
  }

  async process({ data }: Job<{ jobPostId: string }>) {
    const jobPost = await this.jobPostsRepository.findById(data.jobPostId);
    if (jobPost?.status !== "posted") {
      return;
    }
    const executors = await this.matchingService.findRecommendedExecutors(jobPost);
    for (const { userId, match } of executors) {
      await this.notificationsService.notify({
        userId,
        type: "recommended_job_post",
        title: `Нове замовлення для вас — ${match}% відповідність`,
        message: `«${jobPost.title}» · ${jobPost.price} ₴`,
        jobPostId: jobPost.id,
      });
    }
  }
}
