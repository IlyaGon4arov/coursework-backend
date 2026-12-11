import { Module } from "@nestjs/common";
import { AccountsModule } from "../accounts/index.js";
import { JobPostsModule } from "../job-posts/index.js";
import { NotificationsModule } from "../notifications/index.js";
import { ExecutorReviewsController } from "./executor-reviews.controller.js";
import { JobPostReviewController } from "./job-post-review.controller.js";
import { ReviewsRepository } from "./reviews.repository.js";
import { ReviewsService } from "./reviews.service.js";

@Module({
  imports: [AccountsModule, JobPostsModule, NotificationsModule],
  controllers: [JobPostReviewController, ExecutorReviewsController],
  providers: [ReviewsService, ReviewsRepository],
})
export class ReviewsModule {}
