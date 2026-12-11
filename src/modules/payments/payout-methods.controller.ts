import { Controller, Get, HttpCode, HttpStatus, Post } from "@nestjs/common";
import { ApiOkResponse } from "@nestjs/swagger";
import { Auth, CurrentUser, type AccessTokenPayload } from "../auth/index.js";
import { PAYMENTS_DTO } from "./dto/index.js";
import { PayoutsService } from "./payouts.service.js";

@Auth()
@Controller("payout-methods")
export class PayoutMethodsController {
  constructor(private readonly payoutsService: PayoutsService) {}

  @Get("my")
  @ApiOkResponse({ standardSchema: PAYMENTS_DTO.payoutMethod.response.body })
  async getMine(@CurrentUser() user: AccessTokenPayload) {
    return await this.payoutsService.getMethod(user.userId);
  }

  @Post("setup")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ standardSchema: PAYMENTS_DTO.setupPayoutMethod.response.body })
  async setup(@CurrentUser() user: AccessTokenPayload) {
    return await this.payoutsService.setupMethod(user.userId);
  }
}
