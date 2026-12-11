import { Module } from "@nestjs/common";
import { ExecutorsModule } from "../executors/index.js";
import { JobPostsModule } from "../job-posts/index.js";
import { MatchingModule } from "../matching/index.js";
import { NotificationsModule } from "../notifications/index.js";
import { PaymentsModule } from "../payments/index.js";
import { PortfolioModule } from "../portfolio/index.js";
import { JobPostProposalsController } from "./job-post-proposals.controller.js";
import { ProposalsController } from "./proposals.controller.js";
import { ProposalsRepository } from "./proposals.repository.js";
import { ProposalsService } from "./proposals.service.js";

@Module({
  imports: [
    ExecutorsModule,
    JobPostsModule,
    MatchingModule,
    NotificationsModule,
    PaymentsModule,
    PortfolioModule,
  ],
  controllers: [JobPostProposalsController, ProposalsController],
  providers: [ProposalsService, ProposalsRepository],
  exports: [ProposalsService],
})
export class ProposalsModule {}
