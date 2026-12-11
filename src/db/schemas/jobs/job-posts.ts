import {
  bigint,
  check,
  index,
  integer,
  primaryKey,
  snakeCase,
  text,
  uuid,
} from "drizzle-orm/pg-core";
import { users } from "../accounts/users.js";
import { currency, jobPostStatus, paymentType } from "../enums.js";
import { files } from "../files.js";
import { categories } from "../dictionaries.js";
import { temporalDate, temporalDateTime } from "../types.js";
import { sql } from "drizzle-orm";

export const jobPosts = snakeCase.table(
  "job_posts",
  {
    id: uuid().primaryKey().defaultRandom(),

    authorId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    title: text().notNull(),
    description: text().notNull(),
    categoryId: uuid()
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    tasks: text().array().notNull().default([]),
    skills: text().array().notNull().default([]),

    status: jobPostStatus().notNull(),
    viewsCount: integer().notNull().default(0),

    price: bigint({ mode: "number" }).notNull(),
    currency: currency().notNull().default("UAH"),

    paymentType: paymentType().notNull(),

    deadline: temporalDate().notNull(),

    publishedAt: temporalDateTime(),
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
    check("chk_job_posts_price_positive", sql`${table.price} > 0`),
    index("idx_job_posts_author").on(table.authorId),
    index("idx_job_posts_category").on(table.categoryId),
    index("idx_job_posts_status").on(table.status),
  ],
);

export const jobPostAttachments = snakeCase.table(
  "job_post_attachments",
  {
    jobPostId: uuid().references(() => jobPosts.id, { onDelete: "cascade" }),
    fileId: uuid().references(() => files.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.jobPostId, table.fileId] }),
    index("idx_job_post_attachments_file").on(table.fileId),
  ],
);

export const savedJobPosts = snakeCase.table(
  "saved_job_posts",
  {
    userId: uuid().references(() => users.id, { onDelete: "cascade" }),
    jobPostId: uuid().references(() => jobPosts.id, { onDelete: "cascade" }),
    createdAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.jobPostId] }),
    index("idx_saved_job_posts_job_post").on(table.jobPostId),
  ],
);
