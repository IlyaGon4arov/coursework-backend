import {
  BadRequestException,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  type RawBodyRequest,
} from "@nestjs/common";
import { ApiExcludeController } from "@nestjs/swagger";
import type { Request } from "express";
import { PAYMENT_FAKER_SIGNATURE_HEADER } from "../../infra/payment-faker/index.js";
import { PaymentWebhooksService } from "./payment-webhooks.service.js";

@ApiExcludeController()
@Controller("payments/webhooks")
export class PaymentWebhooksController {
  constructor(private readonly paymentWebhooksService: PaymentWebhooksService) {}

  @Post("fake")
  @HttpCode(HttpStatus.NO_CONTENT)
  async handle(
    @Req() request: RawBodyRequest<Request>,
    @Headers(PAYMENT_FAKER_SIGNATURE_HEADER) signature?: string,
  ): Promise<void> {
    if (!request.rawBody) {
      throw new BadRequestException("Request body is required");
    }
    await this.paymentWebhooksService.handle({ rawBody: request.rawBody, signature });
  }
}
