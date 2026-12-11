import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Currency } from "../../db/schemas/index.js";
import { PaymentFakerService } from "../../infra/payment-faker/index.js";
import { NotificationsService } from "../notifications/index.js";
import { PayoutsRepository } from "./payouts.repository.js";

interface ReleasedInvoice {
  id: string;
  jobPostId: string;
  title: string;
  payeeId: string;
  amount: number;
  platformFee: number;
  currency: Currency;
}

@Injectable()
export class PayoutsService {
  private readonly clientUrl: string;

  constructor(
    private readonly payoutsRepository: PayoutsRepository,
    private readonly paymentFakerService: PaymentFakerService,
    private readonly notificationsService: NotificationsService,
    config: ConfigService,
  ) {
    this.clientUrl = config.getOrThrow<string>("CLIENT_URL");
  }

  async getMethod(userId: string) {
    const method = await this.payoutsRepository.findMethod(userId);
    return { method: method ? { cardLast4: method.cardLast4, createdAt: method.createdAt } : null };
  }

  async setupMethod(userId: string) {
    return await this.paymentFakerService.createCardSetup({
      userId,
      returnUrl: `${this.clientUrl}/settings/payouts?card=return`,
    });
  }

  async findLast(invoiceId: string) {
    return (await this.payoutsRepository.findLast(invoiceId)) ?? null;
  }

  async send(invoice: ReleasedInvoice) {
    const method = await this.payoutsRepository.findMethod(invoice.payeeId);
    if (!method) {
      await this.notificationsService.notify({
        userId: invoice.payeeId,
        type: "payout_failed",
        title: "Додайте картку для виплат",
        message: `Кошти за замовлення «${invoice.title}» надійдуть, щойно ви додасте картку в налаштуваннях`,
        jobPostId: invoice.jobPostId,
        invoiceId: invoice.id,
      });
      return;
    }
    const id = await this.payoutsRepository.create({
      invoiceId: invoice.id,
      payoutMethodId: method.id,
      provider: "fake",
      amount: invoice.amount - invoice.platformFee,
      currency: invoice.currency,
    });
    if (id) {
      const { payoutId } = this.paymentFakerService.payout(method.providerToken);
      await this.payoutsRepository.markAsProcessing({ id, providerPayoutId: payoutId });
    }
  }

  async handleCardSaved({
    userId,
    cardToken,
    last4,
  }: {
    userId: string;
    cardToken: string;
    last4: string;
  }) {
    await this.payoutsRepository.replaceMethod({
      userId,
      providerToken: cardToken,
      cardLast4: last4,
    });
    for (const invoice of await this.payoutsRepository.findInvoicesToPayOut(userId)) {
      await this.send(invoice);
    }
  }

  async handleFinished(input: {
    providerPayoutId: string;
    status: "succeeded" | "failed";
    failureReason?: string;
  }) {
    const payout = await this.payoutsRepository.finish(input);
    if (!payout) {
      return;
    }
    const isSucceeded = input.status === "succeeded";
    await this.notificationsService.notify({
      userId: payout.payeeId,
      type: isSucceeded ? "payout_completed" : "payout_failed",
      title: isSucceeded ? "Виплату зараховано" : "Не вдалося здійснити виплату",
      message: isSucceeded
        ? `${payout.amount} ₴ за замовлення «${payout.title}»`
        : `Змініть картку в налаштуваннях, щоб отримати ${payout.amount} ₴ за замовлення «${payout.title}»`,
      jobPostId: payout.jobPostId,
      invoiceId: payout.invoiceId,
    });
  }
}
