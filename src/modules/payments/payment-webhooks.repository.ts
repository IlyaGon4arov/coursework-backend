import { InjectTransaction, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { DrizzleTx, webhookEvents } from "../../db/schemas/index.js";
import type { PaymentFakerEvent } from "../../infra/payment-faker/index.js";

const isEvent = (eventId: string) =>
  and(eq(webhookEvents.provider, "fake"), eq(webhookEvents.eventId, eventId));

@Injectable()
export class PaymentWebhooksRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  async save(event: PaymentFakerEvent) {
    await this.db
      .insert(webhookEvents)
      .values({ provider: "fake", eventId: event.id, type: event.type, payload: event })
      .onConflictDoNothing({ target: [webhookEvents.provider, webhookEvents.eventId] });
  }

  async isProcessed(eventId: string) {
    const result = await this.db
      .select({ processedAt: webhookEvents.processedAt })
      .from(webhookEvents)
      .where(isEvent(eventId));
    return Boolean(result[0]?.processedAt);
  }

  async markAsProcessed(eventId: string) {
    await this.db
      .update(webhookEvents)
      .set({ processedAt: Temporal.Now.instant(), error: null })
      .where(isEvent(eventId));
  }

  async saveError({ eventId, error }: { eventId: string; error: string }) {
    await this.db.update(webhookEvents).set({ error }).where(isEvent(eventId));
  }
}
