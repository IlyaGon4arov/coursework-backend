import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { Injectable, Logger, NotFoundException, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Redis } from "ioredis";
import { InjectRedis } from "../redis/index.js";

export const PAYMENT_FAKER_SIGNATURE_HEADER = "x-payment-faker-signature";

const SESSION_TTL_SECONDS = 24 * 60 * 60;
const WEBHOOK_DELAY_MS = 1000;
const FAILING_PAYOUT_LAST4 = "0000";

const paymentKey = (id: string) => `payment-faker:payment:${id}`;
const cardKey = (id: string) => `payment-faker:card:${id}`;

export type PaymentSession = {
  amount: number;
  currency: string;
  description: string;
  returnUrl: string;
};

export type CardSession = {
  userId: string;
  returnUrl: string;
};

type PaymentFakerEventBody =
  | { type: "payment.succeeded"; paymentId: string }
  | { type: "payment.failed"; paymentId: string; reason: string }
  | { type: "card.saved"; userId: string; cardToken: string; last4: string }
  | { type: "refund.succeeded"; refundId: string }
  | { type: "payout.succeeded"; payoutId: string }
  | { type: "payout.failed"; payoutId: string; reason: string };

export type PaymentFakerEvent = { id: string } & PaymentFakerEventBody;

@Injectable()
export class PaymentFakerService {
  private readonly logger = new Logger(PaymentFakerService.name);
  private readonly publicUrl: string;
  private readonly webhookUrl: string;
  private readonly webhookSecret: string;

  constructor(
    @InjectRedis() private readonly redis: Redis,
    config: ConfigService,
  ) {
    this.publicUrl = config.getOrThrow<string>("PAYMENT_FAKER_PUBLIC_URL");
    this.webhookUrl = config.getOrThrow<string>("PAYMENT_FAKER_WEBHOOK_URL");
    this.webhookSecret = config.getOrThrow<string>("PAYMENT_FAKER_WEBHOOK_SECRET");
  }

  async createPayment(payment: PaymentSession) {
    const paymentId = randomUUID();
    await this.saveSession(paymentKey(paymentId), payment);
    return { paymentId, checkoutUrl: `${this.publicUrl}/payment-faker/payments/${paymentId}` };
  }

  async createCardSetup(card: CardSession) {
    const setupId = randomUUID();
    await this.saveSession(cardKey(setupId), card);
    return { setupUrl: `${this.publicUrl}/payment-faker/cards/${setupId}` };
  }

  refund() {
    const refundId = randomUUID();
    this.sendWebhook({ type: "refund.succeeded", refundId });
    return { refundId };
  }

  payout(cardToken: string) {
    const payoutId = randomUUID();
    if (cardToken.endsWith(FAILING_PAYOUT_LAST4)) {
      this.sendWebhook({ type: "payout.failed", payoutId, reason: "card_blocked" });
    } else {
      this.sendWebhook({ type: "payout.succeeded", payoutId });
    }
    return { payoutId };
  }

  parseWebhook(rawBody: Buffer, signature = ""): PaymentFakerEvent {
    const expected = Buffer.from(this.sign(rawBody));
    const received = Buffer.from(signature);
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
      throw new UnauthorizedException("Invalid webhook signature");
    }
    return JSON.parse(rawBody.toString()) as PaymentFakerEvent;
  }

  getPayment(id: string) {
    return this.parseSession<PaymentSession>(this.redis.get(paymentKey(id)));
  }

  getCardSetup(id: string) {
    return this.parseSession<CardSession>(this.redis.get(cardKey(id)));
  }

  async completePayment(paymentId: string, success: boolean) {
    const { returnUrl } = await this.parseSession<PaymentSession>(
      this.redis.getdel(paymentKey(paymentId)),
    );
    this.sendWebhook(
      success
        ? { type: "payment.succeeded", paymentId }
        : { type: "payment.failed", paymentId, reason: "card_declined" },
    );
    return returnUrl;
  }

  async saveCard(setupId: string, cardNumber: string) {
    const { userId, returnUrl } = await this.parseSession<CardSession>(
      this.redis.getdel(cardKey(setupId)),
    );
    const last4 = cardNumber.slice(-4);
    this.sendWebhook({
      type: "card.saved",
      userId,
      cardToken: `card_${randomUUID()}_${last4}`,
      last4,
    });
    return returnUrl;
  }

  private async saveSession(key: string, session: PaymentSession | CardSession) {
    await this.redis.set(key, JSON.stringify(session), "EX", SESSION_TTL_SECONDS);
  }

  private async parseSession<T>(session: Promise<string | null>): Promise<T> {
    const raw = await session;
    if (!raw) throw new NotFoundException("Payment page not found or already completed");
    return JSON.parse(raw) as T;
  }

  private sign(body: string | Buffer) {
    return createHmac("sha256", this.webhookSecret).update(body).digest("hex");
  }

  private sendWebhook(event: PaymentFakerEventBody) {
    setTimeout(() => void this.deliver({ id: randomUUID(), ...event }), WEBHOOK_DELAY_MS);
  }

  private async deliver(event: PaymentFakerEvent) {
    const body = JSON.stringify(event);
    try {
      const response = await fetch(this.webhookUrl, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          [PAYMENT_FAKER_SIGNATURE_HEADER]: this.sign(body),
        },
        body,
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
    } catch (error) {
      this.logger.error(`Webhook ${event.type} was not delivered: ${String(error)}`);
    }
  }
}
