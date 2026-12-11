import { snakeCase, uuid, text, integer, index, check } from "drizzle-orm/pg-core";
import { temporalDateTime } from "./types.js";
import { sql } from "drizzle-orm";
import { filePurpose } from "./enums.js";
import { users } from "./accounts/users.js";

export const files = snakeCase.table(
  "files",
  {
    id: uuid().primaryKey().defaultRandom(),
    path: text().notNull().unique(),

    purpose: filePurpose().notNull(),
    originalName: text().notNull(),
    mimeType: text().notNull(),
    sizeBytes: integer().notNull(),

    uploadedById: uuid().references(() => users.id, { onDelete: "set null" }),

    createdAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
  },
  (table) => [
    check("chk_files_size_bytes_positive", sql`${table.sizeBytes} >= 0`),
    index("idx_files_uploaded_by").on(table.uploadedById),
  ],
);
