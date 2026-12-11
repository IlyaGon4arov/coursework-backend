import { index, primaryKey, snakeCase, unique, uuid } from "drizzle-orm/pg-core";
import { users } from "../accounts/users.js";
import { jobPosts } from "../jobs/job-posts.js";
import { sql } from "drizzle-orm";
import { temporalDateTime } from "../types.js";

export const chats = snakeCase.table(
  "chats",
  {
    id: uuid().primaryKey().defaultRandom(),

    jobPostId: uuid()
      .notNull()
      .references(() => jobPosts.id, { onDelete: "cascade" }),
    executorId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    createdAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
  },
  (table) => [
    unique("uq_chats_job_post_executor").on(table.jobPostId, table.executorId),
    index("idx_chats_executor").on(table.executorId),
  ],
);

export const chatParticipants = snakeCase.table(
  "chat_participants",
  {
    chatId: uuid().references(() => chats.id, { onDelete: "cascade" }),
    userId: uuid().references(() => users.id, { onDelete: "cascade" }),
    lastReadAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
  },
  (table) => [
    primaryKey({ columns: [table.chatId, table.userId] }),
    index("idx_chat_participants_user").on(table.userId),
  ],
);
