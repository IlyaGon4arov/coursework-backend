import { bigint, check, index, primaryKey, snakeCase, text, uuid } from "drizzle-orm/pg-core";
import { currency } from "../enums.js";
import { categories, specializations } from "../dictionaries.js";
import { profiles } from "./base-profiles.js";
import { temporalDateTime } from "../types.js";
import { sql } from "drizzle-orm";

export const executorProfiles = snakeCase.table(
  "executor_profiles",
  {
    userId: uuid()
      .primaryKey()
      .references(() => profiles.userId, { onDelete: "cascade" }),

    rate: bigint({ mode: "number" }),
    currency: currency().notNull().default("UAH"),

    specializationId: uuid().references(() => specializations.id, { onDelete: "set null" }),
    skills: text().array().notNull().default([]),

    verifiedAt: temporalDateTime(),
    createdAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
    updatedAt: temporalDateTime()
      .notNull()
      .default(sql`now()`)
      .$onUpdate(() => sql`now()`),
  },
  (table) => [
    check("chk_executor_profiles_rate_positive", sql`${table.rate} is null or ${table.rate} > 0`),
    index("idx_executor_profiles_specialization").on(table.specializationId),
  ],
);

export const customerProfiles = snakeCase.table("customer_profiles", {
  userId: uuid()
    .primaryKey()
    .references(() => profiles.userId, { onDelete: "cascade" }),

  verifiedAt: temporalDateTime(),
  createdAt: temporalDateTime()
    .notNull()
    .default(sql`now()`),
  updatedAt: temporalDateTime()
    .notNull()
    .default(sql`now()`)
    .$onUpdate(() => sql`now()`),
});

export const executorProfilesToCategories = snakeCase.table(
  "executor_profiles_to_categories",
  {
    executorUserId: uuid()
      .notNull()
      .references(() => executorProfiles.userId, { onDelete: "cascade" }),
    categoryId: uuid()
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    createdAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
  },
  (table) => [
    primaryKey({ columns: [table.executorUserId, table.categoryId] }),
    index("idx_executor_profiles_to_categories_category").on(table.categoryId),
  ],
);
