import { Module } from "@nestjs/common";
import { PaymentFakerModule } from "../../infra/payment-faker/index.js";
import { NotificationsModule } from "../notifications/index.js";
import { InvoiceController } from "./invoice.controller.js";
import { PaymentWebhooksController } from "./payment-webhooks.controller.js";
import { PaymentWebhooksRepository } from "./payment-webhooks.repository.js";
import { PaymentWebhooksService } from "./payment-webhooks.service.js";
import { PaymentsRepository } from "./payments.repository.js";
import { PaymentsService } from "./payments.service.js";
import { PayoutMethodsController } from "./payout-methods.controller.js";
import { PayoutsRepository } from "./payouts.repository.js";
import { PayoutsService } from "./payouts.service.js";

@Module({
  imports: [NotificationsModule, PaymentFakerModule],
  controllers: [InvoiceController, PayoutMethodsController, PaymentWebhooksController],
  providers: [
    PaymentsService,
    PaymentsRepository,
    PayoutsService,
    PayoutsRepository,
    PaymentWebhooksService,
    PaymentWebhooksRepository,
  ],
  exports: [PaymentsService, PayoutsService],
})
export class PaymentsModule {}
