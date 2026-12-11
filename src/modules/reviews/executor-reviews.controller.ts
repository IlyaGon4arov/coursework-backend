import { Controller, Get, Param, ParseUUIDPipe, Query } from "@nestjs/common";
import { ApiOkResponse } from "@nestjs/swagger";
import type { Pagination } from "../../shared/index.js";
import { REVIEWS_DTO } from "./dto/index.js";
import { ReviewsService } from "./reviews.service.js";

@Controller("executors/:executorId/reviews")
export class ExecutorReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get()
  @ApiOkResponse({ standardSchema: REVIEWS_DTO.list.response.body })
  async findByExecutor(
    @Param("executorId", ParseUUIDPipe) executorId: string,
    @Query({ schema: REVIEWS_DTO.list.request.query }) query: Pagination,
  ) {
    return await this.reviewsService.findPublicByExecutor({ executorId, ...query });
  }
}
