import { Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post } from "@nestjs/common";
import {
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
} from "@nestjs/swagger";
import { errorResponseSchema } from "../../shared/index.js";
import { Auth, CurrentUser, type AccessTokenPayload } from "../auth/index.js";
import { PAYMENTS_DTO } from "./dto/index.js";
import { PaymentsService } from "./payments.service.js";

@Auth()
@Controller("job-posts/:jobPostId/invoice")
@ApiForbiddenResponse({ standardSchema: errorResponseSchema })
export class InvoiceController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Get()
  @ApiOkResponse({ standardSchema: PAYMENTS_DTO.invoice.response.body })
  async get(
    @CurrentUser() user: AccessTokenPayload,
    @Param("jobPostId", ParseUUIDPipe) jobPostId: string,
  ) {
    return await this.paymentsService.getForJobPost({ jobPostId, userId: user.userId });
  }

  @Post("pay")
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ standardSchema: PAYMENTS_DTO.pay.response.body })
  @ApiNotFoundResponse({ standardSchema: errorResponseSchema })
  @ApiConflictResponse({ standardSchema: errorResponseSchema })
  async pay(
    @CurrentUser() user: AccessTokenPayload,
    @Param("jobPostId", ParseUUIDPipe) jobPostId: string,
  ) {
    return await this.paymentsService.pay({ jobPostId, userId: user.userId });
  }
}
