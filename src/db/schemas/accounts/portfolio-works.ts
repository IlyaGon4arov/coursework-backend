import { sql } from "drizzle-orm";
import { index, snakeCase, uuid, text } from "drizzle-orm/pg-core";
import { temporalDateTime } from "../types.js";
import { categories } from "../dictionaries.js";
import { files } from "../files.js";
import { users } from "./users.js";

export const portfolioWorks = snakeCase.table(
  "portfolio_works",
  {
    id: uuid().primaryKey().defaultRandom(),

    title: text().notNull(),
    categoryId: uuid().references(() => categories.id, { onDelete: "set null" }),
    imageId: uuid().references(() => files.id, { onDelete: "set null" }),
    link: text(),

    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    verifiedAt: temporalDateTime(),
    markedAsFavoriteAt: temporalDateTime(),
    createdAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
    updatedAt: temporalDateTime()
      .notNull()
      .default(sql`now()`)
      .$onUpdate(() => sql`now()`),
  },
  (table) => [
    index("idx_portfolio_works_user").on(table.userId),
    index("idx_portfolio_works_category").on(table.categoryId),
    index("idx_portfolio_works_image").on(table.imageId),
  ],
);
