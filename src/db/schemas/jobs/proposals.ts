import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  index,
  integer,
  primaryKey,
  snakeCase,
  text,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { temporalDateTime } from "../types.js";
import { users } from "../accounts/users.js";
import { jobPosts } from "./job-posts.js";
import { currency } from "../enums.js";
import { portfolioWorks } from "../accounts/portfolio-works.js";

export const proposals = snakeCase.table(
  "proposals",
  {
    id: uuid().primaryKey().defaultRandom(),

    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    jobPostId: uuid()
      .notNull()
      .references(() => jobPosts.id, { onDelete: "cascade" }),

    price: bigint({ mode: "number" }).notNull(),
    currency: currency().notNull().default("UAH"),
    executionDays: integer().notNull(),

    message: text().notNull(),

    markedAsFavoriteAt: temporalDateTime(),
    acceptedAt: temporalDateTime(),
    createdAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
    updatedAt: temporalDateTime()
      .notNull()
      .default(sql`now()`)
      .$onUpdate(() => sql`now()`),
  },
  (table) => [
    unique("uq_proposals_user_per_job_post").on(table.userId, table.jobPostId),
    uniqueIndex("uq_proposals_one_accepted_per_job_post")
      .on(table.jobPostId)
      .where(sql`${table.acceptedAt} is not null`),
    index("idx_proposals_job_post").on(table.jobPostId),
    check("chk_proposals_price_positive", sql`${table.price} > 0`),
    check("chk_proposals_execution_days_positive", sql`${table.executionDays} > 0`),
  ],
);

export const proposalPinnedWorks = snakeCase.table(
  "proposal_pinned_works",
  {
    proposalId: uuid().references(() => proposals.id, { onDelete: "cascade" }),
    portfolioWorkId: uuid().references(() => portfolioWorks.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.proposalId, table.portfolioWorkId] }),
    index("idx_proposal_pinned_works_portfolio_work").on(table.portfolioWorkId),
  ],
);
