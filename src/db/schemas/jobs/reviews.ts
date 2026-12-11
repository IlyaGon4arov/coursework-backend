import { boolean, check, index, smallint, snakeCase, text, uuid } from "drizzle-orm/pg-core";
import { temporalDateTime } from "../types.js";
import { sql } from "drizzle-orm";
import { jobPosts } from "./job-posts.js";
import { users } from "../accounts/users.js";

export const reviews = snakeCase.table(
  "reviews",
  {
    id: uuid().primaryKey().defaultRandom(),

    jobPostId: uuid()
      .unique()
      .references(() => jobPosts.id, { onDelete: "set null" }),
    authorId: uuid().references(() => users.id, { onDelete: "set null" }),
    executorId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    mark: smallint().notNull(),
    qualityMark: smallint().notNull(),
    deadlinesMark: smallint().notNull(),
    communicationMark: smallint().notNull(),
    message: text(),
    isPublic: boolean().notNull().default(true),

    createdAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
  },
  (table) => [
    check("chk_reviews_mark_limits", sql`${table.mark} between 1 and 5`),
    check("chk_reviews_quality_mark_limits", sql`${table.qualityMark} between 1 and 5`),
    check("chk_reviews_deadlines_mark_limits", sql`${table.deadlinesMark} between 1 and 5`),
    check("chk_reviews_communication_mark_limits", sql`${table.communicationMark} between 1 and 5`),
    check("chk_reviews_not_self", sql`${table.authorId} != ${table.executorId}`),
    index("idx_reviews_executor").on(table.executorId),
    index("idx_reviews_author").on(table.authorId),
  ],
);
