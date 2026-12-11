import { Injectable } from "@nestjs/common";
import { StatisticsRepository } from "./statistics.repository.js";

@Injectable()
export class StatisticsService {
  constructor(private readonly statisticsRepository: StatisticsRepository) {}

  async get() {
    return {
      executorsCount: await this.statisticsRepository.countExecutors(),
      completedJobPostsCount: await this.statisticsRepository.countCompletedJobPosts(),
      averageRating: await this.statisticsRepository.getAverageRating(),
      averageHoursToFirstProposal: await this.statisticsRepository.getAverageHoursToFirstProposal(),
    };
  }
}
