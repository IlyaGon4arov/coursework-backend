import { Body, Controller, Get, Param, ParseUUIDPipe, Patch } from "@nestjs/common";
import { ApiBadRequestResponse, ApiNotFoundResponse, ApiOkResponse } from "@nestjs/swagger";
import { errorResponseSchema } from "../../shared/index.js";
import { Auth, CurrentUser, type AccessTokenPayload } from "../auth/index.js";
import { AccountsService } from "./accounts.service.js";
import { ACCOUNTS_DTO } from "./dto/index.js";
import type { UpdateExecutorProfileRequestBody } from "./dto/update-executor-profile/update-executor-profile.request.dto.js";
import type { UpdateProfileRequestBody } from "./dto/update-profile/update-profile.request.dto.js";
import { UserCardsService } from "./user-cards.service.js";

@Controller("profiles")
@ApiBadRequestResponse({ standardSchema: errorResponseSchema })
export class AccountsController {
  constructor(
    private readonly accountsService: AccountsService,
    private readonly userCardsService: UserCardsService,
  ) {}

  @Auth()
  @Get("me")
  @ApiOkResponse({ standardSchema: ACCOUNTS_DTO.me.response.body })
  async getMine(@CurrentUser() user: AccessTokenPayload) {
    return await this.accountsService.getMine(user.userId);
  }

  @Auth()
  @Patch("me")
  @ApiOkResponse({ standardSchema: ACCOUNTS_DTO.update.response.body })
  async update(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: ACCOUNTS_DTO.update.request.body }) body: UpdateProfileRequestBody,
  ) {
    return await this.accountsService.update({ ...body, userId: user.userId });
  }

  @Auth()
  @Patch("me/executor")
  @ApiOkResponse({ standardSchema: ACCOUNTS_DTO.updateExecutor.response.body })
  async updateExecutor(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: ACCOUNTS_DTO.updateExecutor.request.body })
    body: UpdateExecutorProfileRequestBody,
  ) {
    return await this.accountsService.updateExecutor({ ...body, userId: user.userId });
  }

  @Get(":userId")
  @ApiOkResponse({ standardSchema: ACCOUNTS_DTO.public.response.body })
  @ApiNotFoundResponse({ standardSchema: errorResponseSchema })
  async getPublic(@Param("userId", ParseUUIDPipe) userId: string) {
    return await this.userCardsService.getPublicProfile(userId);
  }
}
