import { snakeCase, bigint, check, index, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { temporalDateTime } from "../types.js";
import { jobPosts } from "../jobs/job-posts.js";
import { users } from "../accounts/users.js";
import { currency, invoiceStatus } from "../enums.js";

export const invoices = snakeCase.table(
  "invoices",
  {
    id: uuid().primaryKey().defaultRandom(),

    jobPostId: uuid()
      .notNull()
      .references(() => jobPosts.id, { onDelete: "restrict" }),
    payerId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    payeeId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),

    amount: bigint({ mode: "number" }).notNull(),
    platformFee: bigint({ mode: "number" }).notNull().default(0),
    currency: currency().notNull(),

    status: invoiceStatus().notNull().default("pending"),

    dueAt: temporalDateTime(),
    paidAt: temporalDateTime(),
    releasedAt: temporalDateTime(),
    refundedAt: temporalDateTime(),

    createdAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
    updatedAt: temporalDateTime()
      .notNull()
      .default(sql`now()`)
      .$onUpdate(() => sql`now()`),
  },
  (table) => [
    check("chk_invoices_amount_positive", sql`${table.amount} > 0`),
    check(
      "chk_invoices_fee_limits",
      sql`${table.platformFee} >= 0 and ${table.platformFee} < ${table.amount}`,
    ),
    check("chk_invoices_not_self", sql`${table.payerId} != ${table.payeeId}`),
    uniqueIndex("uq_invoices_active_per_job")
      .on(table.jobPostId)
      .where(sql`${table.status} in ('pending', 'paid', 'released')`),
    index("idx_invoices_job_post").on(table.jobPostId),
    index("idx_invoices_payer").on(table.payerId),
    index("idx_invoices_payee").on(table.payeeId),
  ],
);
