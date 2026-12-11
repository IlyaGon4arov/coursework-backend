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
import { currency, paymentAttemptStatus, paymentProvider } from "../enums.js";
import { invoices } from "./invoices.js";

export const paymentAttempts = snakeCase.table(
  "payment_attempts",
  {
    id: uuid().primaryKey().defaultRandom(),

    invoiceId: uuid()
      .notNull()
      .references(() => invoices.id, { onDelete: "restrict" }),

    provider: paymentProvider().notNull(),
    providerPaymentId: text(),
    checkoutUrl: text(),

    amount: bigint({ mode: "number" }).notNull(),
    currency: currency().notNull(),

    status: paymentAttemptStatus().notNull().default("created"),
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
    check("chk_payment_attempts_amount_positive", sql`${table.amount} > 0`),
    unique("uq_payment_attempts_provider_id").on(table.provider, table.providerPaymentId),
    uniqueIndex("uq_payment_attempts_succeeded_per_invoice")
      .on(table.invoiceId)
      .where(sql`${table.status} = 'succeeded'`),
    index("idx_payment_attempts_invoice").on(table.invoiceId),
  ],
);
