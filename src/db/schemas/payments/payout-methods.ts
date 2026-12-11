import {
  snakeCase,
  check,
  index,
  smallint,
  text,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { temporalDateTime } from "../types.js";
import { users } from "../accounts/users.js";
import { paymentProvider } from "../enums.js";

export const payoutMethods = snakeCase.table(
  "payout_methods",
  {
    id: uuid().primaryKey().defaultRandom(),

    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    provider: paymentProvider().notNull(),
    providerToken: text().notNull(),

    cardLast4: text().notNull(),
    cardBrand: text(),
    cardExpMonth: smallint(),
    cardExpYear: smallint(),

    deletedAt: temporalDateTime(),
    createdAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
  },
  (table) => [
    unique("uq_payout_methods_provider_token").on(table.provider, table.providerToken),
    check("chk_payout_methods_last4", sql`${table.cardLast4} ~ '^[0-9]{4}$'`),
    check(
      "chk_payout_methods_card_exp",
      sql`(${table.cardExpMonth} is null and ${table.cardExpYear} is null) or (${table.cardExpMonth} between 1 and 12 and ${table.cardExpYear} between 2000 and 2100)`,
    ),
    uniqueIndex("uq_payout_methods_active_per_user")
      .on(table.userId)
      .where(sql`${table.deletedAt} is null`),
    index("idx_payout_methods_user").on(table.userId),
  ],
);
