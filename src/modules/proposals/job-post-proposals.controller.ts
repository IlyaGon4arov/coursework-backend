import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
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
import type { CreateProposalRequestBody } from "./dto/create-proposal/create-proposal.request.dto.js";
import { PROPOSALS_DTO } from "./dto/index.js";
import type { ListProposalsRequestQuery } from "./dto/list-proposals/list-proposals.request.dto.js";
import { ProposalsService } from "./proposals.service.js";

@Auth()
@Controller("job-posts/:jobPostId/proposals")
@ApiBadRequestResponse({ standardSchema: errorResponseSchema })
@ApiForbiddenResponse({ standardSchema: errorResponseSchema })
@ApiNotFoundResponse({ standardSchema: errorResponseSchema })
export class JobPostProposalsController {
  constructor(private readonly proposalsService: ProposalsService) {}

  @Get()
  @ApiOkResponse({ standardSchema: PROPOSALS_DTO.list.response.body })
  async findByJobPost(
    @CurrentUser() user: AccessTokenPayload,
    @Param("jobPostId", ParseUUIDPipe) jobPostId: string,
    @Query({ schema: PROPOSALS_DTO.list.request.query }) query: ListProposalsRequestQuery,
  ) {
    return await this.proposalsService.findByJobPost({ ...query, jobPostId, userId: user.userId });
  }

  @Post()
  @ApiCreatedResponse({ standardSchema: PROPOSALS_DTO.create.response.body })
  @ApiConflictResponse({ standardSchema: errorResponseSchema })
  async create(
    @CurrentUser() user: AccessTokenPayload,
    @Param("jobPostId", ParseUUIDPipe) jobPostId: string,
    @Body({ schema: PROPOSALS_DTO.create.request.body }) body: CreateProposalRequestBody,
  ) {
    return await this.proposalsService.create({ ...body, jobPostId, userId: user.userId });
  }
}
