import {
  snakeCase,
  bigint,
  check,
  index,
  text,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { temporalDateTime } from "../types.js";
import { currency, paymentProvider, transferStatus } from "../enums.js";
import { invoices } from "./invoices.js";
import { paymentAttempts } from "./payment-attempts.js";

export const refunds = snakeCase.table(
  "refunds",
  {
    id: uuid().primaryKey().defaultRandom(),

    invoiceId: uuid()
      .notNull()
      .references(() => invoices.id, { onDelete: "restrict" }),
    paymentAttemptId: uuid()
      .notNull()
      .references(() => paymentAttempts.id, { onDelete: "restrict" }),

    provider: paymentProvider().notNull(),
    providerRefundId: text(),

    amount: bigint({ mode: "number" }).notNull(),
    currency: currency().notNull(),
    reason: text(),

    status: transferStatus().notNull().default("pending"),
    failureReason: text(),

    completedAt: temporalDateTime(),
    createdAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
    updatedAt: temporalDateTime()
      .notNull()
      .default(sql`now()`)
      .$onUpdate(() => sql`now()`),
  },
  (table) => [
    check("chk_refunds_amount_positive", sql`${table.amount} > 0`),
    unique("uq_refunds_provider_id").on(table.provider, table.providerRefundId),
    uniqueIndex("uq_refunds_active_per_invoice")
      .on(table.invoiceId)
      .where(sql`${table.status} <> 'failed'`),
    index("idx_refunds_invoice").on(table.invoiceId),
    index("idx_refunds_payment_attempt").on(table.paymentAttemptId),
  ],
);
