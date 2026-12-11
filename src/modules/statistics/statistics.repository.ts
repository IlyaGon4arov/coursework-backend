import { InjectTransaction, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import { avg, eq, isNotNull, min, sql } from "drizzle-orm";
import {
  DrizzleTx,
  executorProfiles,
  jobPosts,
  proposals,
  reviews,
} from "../../db/schemas/index.js";

@Injectable()
export class StatisticsRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  async countExecutors() {
    return await this.db.$count(executorProfiles, isNotNull(executorProfiles.rate));
  }

  async countCompletedJobPosts() {
    return await this.db.$count(jobPosts, eq(jobPosts.status, "completed"));
  }

  async getAverageRating() {
    const result = await this.db
      .select({ rating: avg(reviews.mark).mapWith(Number) })
      .from(reviews);
    return result[0]?.rating ?? null;
  }

  async getAverageHoursToFirstProposal() {
    const firstProposals = this.db
      .select({
        jobPostId: proposals.jobPostId,
        createdAt: min(proposals.createdAt).as("first_created_at"),
      })
      .from(proposals)
      .groupBy(proposals.jobPostId)
      .as("first_proposals");

    const result = await this.db
      .select({
        hours:
          sql<number>`avg(extract(epoch from ${firstProposals.createdAt} - ${jobPosts.publishedAt}) / 3600)`.mapWith(
            Number,
          ),
      })
      .from(jobPosts)
      .innerJoin(firstProposals, eq(firstProposals.jobPostId, jobPosts.id));
    return result[0]?.hours ?? null;
  }
}
