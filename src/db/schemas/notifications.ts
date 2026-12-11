import { boolean, check, index, primaryKey, snakeCase, text, uuid } from "drizzle-orm/pg-core";
import { temporalDateTime } from "./types.js";
import { sql } from "drizzle-orm";
import { notificationCategory, notificationType } from "./enums.js";
import { chats } from "./chats/chats.js";
import { jobPosts } from "./jobs/job-posts.js";
import { reviews } from "./jobs/reviews.js";
import { proposals } from "./jobs/proposals.js";
import { users } from "./accounts/users.js";
import { invoices } from "./payments/invoices.js";

export const notifications = snakeCase.table(
  "notifications",
  {
    id: uuid().primaryKey().defaultRandom(),

    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    type: notificationType().notNull(),
    title: text().notNull(),
    message: text().notNull(),

    chatId: uuid().references(() => chats.id, { onDelete: "cascade" }),
    proposalId: uuid().references(() => proposals.id, { onDelete: "cascade" }),
    jobPostId: uuid().references(() => jobPosts.id, { onDelete: "cascade" }),
    reviewId: uuid().references(() => reviews.id, { onDelete: "cascade" }),
    invoiceId: uuid().references(() => invoices.id, { onDelete: "cascade" }),

    readAt: temporalDateTime(),
    createdAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
  },
  (table) => [
    check(
      "chk_notifications_type_reference",
      sql`case
        when ${table.type} = 'new_message' then ${table.chatId} is not null
        when ${table.type} = 'new_proposal' then ${table.proposalId} is not null
        when ${table.type} in ('chosen_as_executor', 'job_post_status_changed', 'deadline_soon', 'recommended_job_post') then ${table.jobPostId} is not null
        when ${table.type} = 'new_review' then ${table.reviewId} is not null
        when ${table.type} in ('invoice_issued', 'invoice_paid', 'payout_completed', 'payout_failed', 'refund_completed') then ${table.invoiceId} is not null
        else false
      end`,
    ),
    index("idx_notifications_user_created").on(table.userId, table.createdAt.desc()),
    index("idx_notifications_user_unread")
      .on(table.userId)
      .where(sql`${table.readAt} is null`),
    index("idx_notifications_chat")
      .on(table.chatId)
      .where(sql`${table.chatId} is not null`),
    index("idx_notifications_proposal")
      .on(table.proposalId)
      .where(sql`${table.proposalId} is not null`),
    index("idx_notifications_job_post")
      .on(table.jobPostId)
      .where(sql`${table.jobPostId} is not null`),
    index("idx_notifications_review")
      .on(table.reviewId)
      .where(sql`${table.reviewId} is not null`),
    index("idx_notifications_invoice")
      .on(table.invoiceId)
      .where(sql`${table.invoiceId} is not null`),
  ],
);

export const notificationSettings = snakeCase.table(
  "notification_settings",
  {
    userId: uuid().references(() => users.id, { onDelete: "cascade" }),
    category: notificationCategory().notNull(),
    email: boolean().notNull(),
    site: boolean().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.category] })],
);
