import { check, index, pgEnum, primaryKey, snakeCase, text, uuid } from "drizzle-orm/pg-core";
import { chats } from "./chats.js";
import { users } from "../accounts/users.js";
import { temporalDateTime } from "../types.js";
import { sql } from "drizzle-orm";
import { files } from "../files.js";

export const messagesContentType = pgEnum("message_content_type", ["common", "voice"]);

export const messages = snakeCase.table(
  "messages",
  {
    id: uuid().primaryKey().defaultRandom(),

    contentType: messagesContentType().notNull().default("common"),
    textMessage: text(),
    voiceMessageFileId: uuid().references(() => files.id, { onDelete: "restrict" }),

    chatId: uuid()
      .notNull()
      .references(() => chats.id, { onDelete: "cascade" }),
    authorId: uuid().references(() => users.id, { onDelete: "set null" }),

    createdAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
    editedAt: temporalDateTime(),
    deletedAt: temporalDateTime(),
  },
  (table) => [
    check(
      "chk_messages_content",
      sql`(${table.contentType} = 'common' and ${table.voiceMessageFileId} is null) or (${table.contentType} = 'voice' and ${table.textMessage} is null and ${table.voiceMessageFileId} is not null)`,
    ),
    index("idx_messages_chat_created").on(table.chatId, table.createdAt.desc()),
    index("idx_messages_author").on(table.authorId),
    index("idx_messages_voice_file").on(table.voiceMessageFileId),
  ],
);

export const messageAttachments = snakeCase.table(
  "message_attachments",
  {
    messageId: uuid().references(() => messages.id, { onDelete: "cascade" }),
    fileId: uuid().references(() => files.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.messageId, table.fileId] }),
    index("idx_message_attachments_file").on(table.fileId),
  ],
);
