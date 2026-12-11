import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
} from "@nestjs/swagger";
import { errorResponseSchema } from "../../shared/index.js";
import { Auth, CurrentUser, OptionalAuth, type AccessTokenPayload } from "../auth/index.js";
import type { CreateJobPostRequestBody } from "./dto/create-job-post/create-job-post.request.dto.js";
import type { FeedRequestQuery } from "./dto/feed/feed.request.dto.js";
import { JOB_POSTS_DTO } from "./dto/index.js";
import type { MyJobPostsRequestQuery } from "./dto/my-job-posts/my-job-posts.request.dto.js";
import type { SubmitJobPostRequestBody } from "./dto/submit-job-post/submit-job-post.request.dto.js";
import type { UpdateJobPostRequestBody } from "./dto/update-job-post/update-job-post.request.dto.js";
import { JobPostsFeedService } from "./job-posts-feed.service.js";
import { JobPostsService } from "./job-posts.service.js";

@Controller("job-posts")
@ApiBadRequestResponse({ standardSchema: errorResponseSchema })
export class JobPostsController {
  constructor(
    private readonly jobPostsService: JobPostsService,
    private readonly jobPostsFeedService: JobPostsFeedService,
  ) {}

  @OptionalAuth()
  @Get()
  @ApiOkResponse({ standardSchema: JOB_POSTS_DTO.feed.response.body })
  @ApiConflictResponse({ standardSchema: errorResponseSchema })
  async getFeed(
    @CurrentUser() user: AccessTokenPayload | undefined,
    @Query({ schema: JOB_POSTS_DTO.feed.request.query }) query: FeedRequestQuery,
  ) {
    return await this.jobPostsFeedService.getFeed({ userId: user?.userId, ...query });
  }

  @Auth()
  @Get("my")
  @ApiOkResponse({ standardSchema: JOB_POSTS_DTO.my.response.body })
  async findMine(
    @CurrentUser() user: AccessTokenPayload,
    @Query({ schema: JOB_POSTS_DTO.my.request.query }) query: MyJobPostsRequestQuery,
  ) {
    return await this.jobPostsService.findMine({ userId: user.userId, ...query });
  }

  @OptionalAuth()
  @Get(":id")
  @ApiOkResponse({ standardSchema: JOB_POSTS_DTO.details.response.body })
  @ApiNotFoundResponse({ standardSchema: errorResponseSchema })
  async getDetails(
    @CurrentUser() user: AccessTokenPayload | undefined,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return await this.jobPostsService.getDetails({ id, userId: user?.userId });
  }

  @Auth()
  @Post()
  @ApiCreatedResponse({ standardSchema: JOB_POSTS_DTO.create.response.body })
  async create(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: JOB_POSTS_DTO.create.request.body }) body: CreateJobPostRequestBody,
  ) {
    return await this.jobPostsService.create({ userId: user.userId, ...body });
  }

  @Auth()
  @Patch(":id")
  @ApiOkResponse({ standardSchema: JOB_POSTS_DTO.update.response.body })
  @ApiForbiddenResponse({ standardSchema: errorResponseSchema })
  @ApiConflictResponse({ standardSchema: errorResponseSchema })
  async update(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseUUIDPipe) id: string,
    @Body({ schema: JOB_POSTS_DTO.update.request.body }) body: UpdateJobPostRequestBody,
  ) {
    return await this.jobPostsService.update({ id, userId: user.userId, ...body });
  }

  @Auth()
  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiForbiddenResponse({ standardSchema: errorResponseSchema })
  @ApiConflictResponse({ standardSchema: errorResponseSchema })
  async delete(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.jobPostsService.delete({ id, userId: user.userId });
  }

  @Auth()
  @Post(":id/publish")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ standardSchema: JOB_POSTS_DTO.details.response.body })
  @ApiConflictResponse({ standardSchema: errorResponseSchema })
  async publish(@CurrentUser() user: AccessTokenPayload, @Param("id", ParseUUIDPipe) id: string) {
    return await this.jobPostsService.publish({ id, userId: user.userId });
  }

  @Auth()
  @Post(":id/submit")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ standardSchema: JOB_POSTS_DTO.details.response.body })
  @ApiConflictResponse({ standardSchema: errorResponseSchema })
  async submit(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseUUIDPipe) id: string,
    @Body({ schema: JOB_POSTS_DTO.submit.request.body }) body: SubmitJobPostRequestBody,
  ) {
    return await this.jobPostsService.submit({ ...body, id, userId: user.userId });
  }

  @Auth()
  @Post(":id/request-changes")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ standardSchema: JOB_POSTS_DTO.details.response.body })
  @ApiConflictResponse({ standardSchema: errorResponseSchema })
  async requestChanges(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseUUIDPipe) id: string,
  ) {
    return await this.jobPostsService.requestChanges({ id, userId: user.userId });
  }

  @Auth()
  @Post(":id/complete")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ standardSchema: JOB_POSTS_DTO.details.response.body })
  @ApiConflictResponse({ standardSchema: errorResponseSchema })
  async complete(@CurrentUser() user: AccessTokenPayload, @Param("id", ParseUUIDPipe) id: string) {
    return await this.jobPostsService.complete({ id, userId: user.userId });
  }

  @Auth()
  @Put(":id/save")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  async save(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.jobPostsService.save({ id, userId: user.userId });
  }

  @Auth()
  @Delete(":id/save")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  async unsave(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.jobPostsService.unsave({ id, userId: user.userId });
  }
}
