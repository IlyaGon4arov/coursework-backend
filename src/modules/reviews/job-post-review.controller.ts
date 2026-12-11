import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
} from "@nestjs/swagger";
import { errorResponseSchema } from "../../shared/index.js";
import { Auth, CurrentUser, type AccessTokenPayload } from "../auth/index.js";
import type { CreateReviewRequestBody } from "./dto/create-review/create-review.request.dto.js";
import { REVIEWS_DTO } from "./dto/index.js";
import { ReviewsService } from "./reviews.service.js";

@Auth()
@Controller("job-posts/:jobPostId/review")
@ApiNotFoundResponse({ standardSchema: errorResponseSchema })
export class JobPostReviewController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get()
  @ApiOkResponse({ standardSchema: REVIEWS_DTO.details.response.body })
  async get(
    @CurrentUser() user: AccessTokenPayload,
    @Param("jobPostId", ParseUUIDPipe) jobPostId: string,
  ) {
    return await this.reviewsService.getByJobPost({ jobPostId, userId: user.userId });
  }

  @Post()
  @ApiCreatedResponse({ standardSchema: REVIEWS_DTO.create.response.body })
  @ApiBadRequestResponse({ standardSchema: errorResponseSchema })
  @ApiForbiddenResponse({ standardSchema: errorResponseSchema })
  @ApiConflictResponse({ standardSchema: errorResponseSchema })
  async create(
    @CurrentUser() user: AccessTokenPayload,
    @Param("jobPostId", ParseUUIDPipe) jobPostId: string,
    @Body({ schema: REVIEWS_DTO.create.request.body }) body: CreateReviewRequestBody,
  ) {
    return await this.reviewsService.create({ ...body, jobPostId, userId: user.userId });
  }
}
