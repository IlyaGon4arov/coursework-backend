import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
} from "@nestjs/swagger";
import { errorResponseSchema } from "../../shared/index.js";
import { Auth, CurrentUser, type AccessTokenPayload } from "../auth/index.js";
import { PROPOSALS_DTO } from "./dto/index.js";
import type { MyProposalsRequestQuery } from "./dto/my-proposals/my-proposals.request.dto.js";
import { ProposalsService } from "./proposals.service.js";

@Auth()
@Controller("proposals")
@ApiBadRequestResponse({ standardSchema: errorResponseSchema })
export class ProposalsController {
  constructor(private readonly proposalsService: ProposalsService) {}

  @Get("my")
  @ApiOkResponse({ standardSchema: PROPOSALS_DTO.my.response.body })
  async findMine(
    @CurrentUser() user: AccessTokenPayload,
    @Query({ schema: PROPOSALS_DTO.my.request.query }) query: MyProposalsRequestQuery,
  ) {
    return await this.proposalsService.findMine({ ...query, userId: user.userId });
  }

  @Post(":id/accept")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiForbiddenResponse({ standardSchema: errorResponseSchema })
  @ApiNotFoundResponse({ standardSchema: errorResponseSchema })
  @ApiConflictResponse({ standardSchema: errorResponseSchema })
  async accept(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.proposalsService.accept({ id, userId: user.userId });
  }

  @Put(":id/favorite")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiForbiddenResponse({ standardSchema: errorResponseSchema })
  @ApiNotFoundResponse({ standardSchema: errorResponseSchema })
  async addToFavorites(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.proposalsService.setFavorite({ id, userId: user.userId, isFavorite: true });
  }

  @Delete(":id/favorite")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiForbiddenResponse({ standardSchema: errorResponseSchema })
  @ApiNotFoundResponse({ standardSchema: errorResponseSchema })
  async removeFromFavorites(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.proposalsService.setFavorite({ id, userId: user.userId, isFavorite: false });
  }
}
