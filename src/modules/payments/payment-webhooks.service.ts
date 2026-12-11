import { Injectable } from "@nestjs/common";
import { PaymentFakerService, type PaymentFakerEvent } from "../../infra/payment-faker/index.js";
import { PaymentWebhooksRepository } from "./payment-webhooks.repository.js";
import { PaymentsService } from "./payments.service.js";
import { PayoutsService } from "./payouts.service.js";

@Injectable()
export class PaymentWebhooksService {
  constructor(
    private readonly webhooksRepository: PaymentWebhooksRepository,
    private readonly paymentFakerService: PaymentFakerService,
    private readonly paymentsService: PaymentsService,
    private readonly payoutsService: PayoutsService,
  ) {}

  async handle({ rawBody, signature }: { rawBody: Buffer; signature?: string }) {
    const event = this.paymentFakerService.parseWebhook(rawBody, signature);
    await this.webhooksRepository.save(event);
    if (await this.webhooksRepository.isProcessed(event.id)) {
      return;
    }
    try {
      await this.process(event);
      await this.webhooksRepository.markAsProcessed(event.id);
    } catch (error) {
      await this.webhooksRepository.saveError({ eventId: event.id, error: String(error) });
      throw error;
    }
  }

  private async process(event: PaymentFakerEvent) {
    switch (event.type) {
      case "payment.succeeded":
        return await this.paymentsService.handlePaymentSucceeded(event.paymentId);
      case "payment.failed":
        return await this.paymentsService.handlePaymentFailed({
          providerPaymentId: event.paymentId,
          reason: event.reason,
        });
      case "refund.succeeded":
        return await this.paymentsService.handleRefundSucceeded(event.refundId);
      case "card.saved":
        return await this.payoutsService.handleCardSaved(event);
      case "payout.succeeded":
        return await this.payoutsService.handleFinished({
          providerPayoutId: event.payoutId,
          status: "succeeded",
        });
      case "payout.failed":
        return await this.payoutsService.handleFinished({
          providerPayoutId: event.payoutId,
          status: "failed",
          failureReason: event.reason,
        });
    }
  }
}
