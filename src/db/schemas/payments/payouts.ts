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
import { payoutMethods } from "./payout-methods.js";

export const payouts = snakeCase.table(
  "payouts",
  {
    id: uuid().primaryKey().defaultRandom(),

    invoiceId: uuid()
      .notNull()
      .references(() => invoices.id, { onDelete: "restrict" }),
    payoutMethodId: uuid()
      .notNull()
      .references(() => payoutMethods.id, { onDelete: "restrict" }),

    provider: paymentProvider().notNull(),
    providerPayoutId: text(),
    amount: bigint({ mode: "number" }).notNull(),
    currency: currency().notNull(),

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
    check("chk_payouts_amount_positive", sql`${table.amount} > 0`),
    unique("uq_payouts_provider_id").on(table.provider, table.providerPayoutId),
    uniqueIndex("uq_payouts_active_per_invoice")
      .on(table.invoiceId)
      .where(sql`${table.status} <> 'failed'`),
    index("idx_payouts_invoice").on(table.invoiceId),
    index("idx_payouts_payout_method").on(table.payoutMethodId),
  ],
);
