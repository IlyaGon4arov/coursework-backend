import { Injectable } from "@nestjs/common";
import { Cron } from "@nestjs/schedule";
import { APP_TIME_ZONE, getToday } from "../../shared/index.js";
import { NotificationsService } from "../notifications/index.js";
import { JobPostsRepository } from "./job-posts.repository.js";

@Injectable()
export class DeadlineReminderService {
  static readonly DAYS_BEFORE_DEADLINE = 2;

  constructor(
    private readonly jobPostsRepository: JobPostsRepository,
    private readonly notificationsService: NotificationsService,
  ) {}

  @Cron("0 9 * * *", { timeZone: APP_TIME_ZONE })
  async remind() {
    const deadline = getToday().add({ days: DeadlineReminderService.DAYS_BEFORE_DEADLINE });
    const jobPosts = await this.jobPostsRepository.findInProgressByDeadline(deadline);

    for (const jobPost of jobPosts) {
      await this.notificationsService.notify({
        userId: jobPost.executorId,
        type: "deadline_soon",
        title: `До дедлайну залишилось ${DeadlineReminderService.DAYS_BEFORE_DEADLINE} дні`,
        message: `Замовлення «${jobPost.title}» потрібно здати до ${deadline.toLocaleString("uk-UA")}`,
        jobPostId: jobPost.id,
      });
    }
  }
}
