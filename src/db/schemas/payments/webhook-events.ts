import { snakeCase, index, jsonb, text, unique, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { temporalDateTime } from "../types.js";
import { paymentProvider } from "../enums.js";

export const webhookEvents = snakeCase.table(
  "webhook_events",
  {
    id: uuid().primaryKey().defaultRandom(),

    provider: paymentProvider().notNull(),
    eventId: text().notNull(),
    type: text().notNull(),
    payload: jsonb().notNull(),

    processedAt: temporalDateTime(),
    error: text(),

    receivedAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
  },
  (table) => [
    unique("uq_webhook_events_provider_event").on(table.provider, table.eventId),
    index("idx_webhook_events_unprocessed")
      .on(table.receivedAt)
      .where(sql`${table.processedAt} is null`),
  ],
);
