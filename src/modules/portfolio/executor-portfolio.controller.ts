import { Controller, Get, Param, ParseUUIDPipe, Query } from "@nestjs/common";
import { ApiOkResponse } from "@nestjs/swagger";
import type { Pagination } from "../../shared/index.js";
import { PORTFOLIO_DTO } from "./dto/index.js";
import { PortfolioService } from "./portfolio.service.js";

@Controller("executors/:executorId/portfolio")
export class ExecutorPortfolioController {
  constructor(private readonly portfolioService: PortfolioService) {}

  @Get()
  @ApiOkResponse({ standardSchema: PORTFOLIO_DTO.list.response.body })
  async findByExecutor(
    @Param("executorId", ParseUUIDPipe) executorId: string,
    @Query({ schema: PORTFOLIO_DTO.list.request.query }) query: Pagination,
  ) {
    return await this.portfolioService.findByUserId({ userId: executorId, ...query });
  }
}
