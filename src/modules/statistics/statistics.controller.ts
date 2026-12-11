import { Controller, Get } from "@nestjs/common";
import { ApiOkResponse } from "@nestjs/swagger";
import { STATISTICS_DTO } from "./dto/index.js";
import { StatisticsService } from "./statistics.service.js";

@Controller("statistics")
export class StatisticsController {
  constructor(private readonly statisticsService: StatisticsService) {}

  @Get()
  @ApiOkResponse({ standardSchema: STATISTICS_DTO.get.response.body })
  async get() {
    return await this.statisticsService.get();
  }
}
