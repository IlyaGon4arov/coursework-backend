import { snakeCase, text, uuid } from "drizzle-orm/pg-core";
import { temporalDateTime } from "../types.js";
import { sql } from "drizzle-orm";

export const users = snakeCase.table("users", {
  id: uuid().primaryKey().defaultRandom(),
  email: text().notNull().unique(),
  emailVerifiedAt: temporalDateTime(),
  lastLoginAt: temporalDateTime(),
  lastOnlineAt: temporalDateTime()
    .notNull()
    .default(sql`now()`),
  createdAt: temporalDateTime()
    .notNull()
    .default(sql`now()`),
});
