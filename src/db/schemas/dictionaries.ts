import { index, primaryKey, snakeCase, text, uuid } from "drizzle-orm/pg-core";
import { temporalDateTime } from "./types.js";
import { sql } from "drizzle-orm";

export const cities = snakeCase.table("cities", {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull().unique(),

  createdAt: temporalDateTime()
    .notNull()
    .default(sql`now()`),
});

export const specializations = snakeCase.table("specializations", {
  id: uuid().primaryKey().defaultRandom(),

  name: text().notNull().unique(),

  createdAt: temporalDateTime()
    .notNull()
    .default(sql`now()`),
});

export const categories = snakeCase.table("categories", {
  id: uuid().primaryKey().defaultRandom(),

  name: text().notNull().unique(),

  createdAt: temporalDateTime()
    .notNull()
    .default(sql`now()`),
});

export const specializationsToCategories = snakeCase.table(
  "specializations_to_categories",
  {
    specializationId: uuid()
      .notNull()
      .references(() => specializations.id, { onDelete: "cascade" }),
    categoryId: uuid()
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    createdAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
  },
  (table) => [
    primaryKey({ columns: [table.specializationId, table.categoryId] }),
    index("idx_specializations_to_categories_category").on(table.categoryId),
  ],
);
