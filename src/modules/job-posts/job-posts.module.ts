import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { FilesModule } from "../files/index.js";
import { MatchingModule } from "../matching/index.js";
import { NotificationsModule } from "../notifications/index.js";
import { PaymentsModule } from "../payments/index.js";
import { DeadlineReminderService } from "./deadline-reminder.service.js";
import { JobPostsFeedRepository } from "./job-posts-feed.repository.js";
import { JobPostsFeedService } from "./job-posts-feed.service.js";
import { JobPostsController } from "./job-posts.controller.js";
import { JobPostsRepository } from "./job-posts.repository.js";
import { JobPostsService } from "./job-posts.service.js";
import { RECOMMENDATIONS_QUEUE, RecommendationsProcessor } from "./recommendations.processor.js";

@Module({
  imports: [
    BullModule.registerQueue({ name: RECOMMENDATIONS_QUEUE }),
    FilesModule,
    MatchingModule,
    NotificationsModule,
    PaymentsModule,
  ],
  controllers: [JobPostsController],
  providers: [
    JobPostsService,
    JobPostsRepository,
    JobPostsFeedService,
    JobPostsFeedRepository,
    RecommendationsProcessor,
    DeadlineReminderService,
  ],
  exports: [JobPostsService],
})
export class JobPostsModule {}
