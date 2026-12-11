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
  Query,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
} from "@nestjs/swagger";
import { errorResponseSchema, type Pagination } from "../../shared/index.js";
import { Auth, CurrentUser, type AccessTokenPayload } from "../auth/index.js";
import type { CreateWorkRequestBody } from "./dto/create-work/create-work.request.dto.js";
import { PORTFOLIO_DTO } from "./dto/index.js";
import type { UpdateWorkRequestBody } from "./dto/update-work/update-work.request.dto.js";
import { PortfolioService } from "./portfolio.service.js";

@Auth()
@Controller("portfolio")
export class PortfolioController {
  constructor(private readonly portfolioService: PortfolioService) {}

  @Get()
  @ApiOkResponse({ standardSchema: PORTFOLIO_DTO.list.response.body })
  async findMine(
    @CurrentUser() user: AccessTokenPayload,
    @Query({ schema: PORTFOLIO_DTO.list.request.query }) query: Pagination,
  ) {
    return await this.portfolioService.findByUserId({ userId: user.userId, ...query });
  }

  @Post()
  @ApiCreatedResponse({ standardSchema: PORTFOLIO_DTO.create.response.body })
  @ApiBadRequestResponse({ standardSchema: errorResponseSchema })
  async create(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: PORTFOLIO_DTO.create.request.body }) body: CreateWorkRequestBody,
  ) {
    return await this.portfolioService.create({ userId: user.userId, ...body });
  }

  @Patch(":id")
  @ApiOkResponse({ standardSchema: PORTFOLIO_DTO.update.response.body })
  @ApiBadRequestResponse({ standardSchema: errorResponseSchema })
  @ApiNotFoundResponse({ standardSchema: errorResponseSchema })
  async update(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseUUIDPipe) id: string,
    @Body({ schema: PORTFOLIO_DTO.update.request.body }) body: UpdateWorkRequestBody,
  ) {
    return await this.portfolioService.update({ id, userId: user.userId, ...body });
  }

  @Delete(":id")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ standardSchema: errorResponseSchema })
  async delete(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.portfolioService.delete({ id, userId: user.userId });
  }
}
