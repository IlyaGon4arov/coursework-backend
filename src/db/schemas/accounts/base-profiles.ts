import { foreignKey, index, snakeCase, text, unique, uuid } from "drizzle-orm/pg-core";
import { users } from "./users.js";
import { files } from "../files.js";
import { cities } from "../dictionaries.js";
import { profileType, role } from "../enums.js";
import { temporalDateTime } from "../types.js";
import { sql } from "drizzle-orm";

export const profiles = snakeCase.table(
  "profiles",
  {
    userId: uuid()
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),

    type: profileType().notNull(),

    avatarId: uuid().references(() => files.id, { onDelete: "set null" }),
    cityId: uuid().references(() => cities.id, { onDelete: "set null" }),

    defaultViewMode: role().notNull().default("customer"),
    description: text(),

    phone: text(),
    telegram: text(),
    website: text(),

    createdAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
    updatedAt: temporalDateTime()
      .notNull()
      .default(sql`now()`)
      .$onUpdate(() => sql`now()`),
  },
  (table) => [
    unique("uq_profiles_user_type").on(table.userId, table.type),
    index("idx_profiles_avatar").on(table.avatarId),
    index("idx_profiles_city").on(table.cityId),
  ],
);

export const humanProfiles = snakeCase.table(
  "human_profiles",
  {
    userId: uuid().primaryKey(),
    profileType: profileType().generatedAlwaysAs(sql`'human'::profile_type`),

    firstName: text().notNull(),
    lastName: text().notNull(),

    createdAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
    updatedAt: temporalDateTime()
      .notNull()
      .default(sql`now()`)
      .$onUpdate(() => sql`now()`),
  },
  (table) => [
    foreignKey({
      name: "fk_human_profiles_profile",
      columns: [table.userId, table.profileType],
      foreignColumns: [profiles.userId, profiles.type],
    }).onDelete("cascade"),
  ],
);

export const legalEntityProfiles = snakeCase.table(
  "legal_entity_profiles",
  {
    userId: uuid().primaryKey(),
    profileType: profileType().generatedAlwaysAs(sql`'legal_entity'::profile_type`),

    name: text().notNull(),

    verifiedAt: temporalDateTime(),
    createdAt: temporalDateTime()
      .notNull()
      .default(sql`now()`),
    updatedAt: temporalDateTime()
      .notNull()
      .default(sql`now()`)
      .$onUpdate(() => sql`now()`),
  },
  (table) => [
    foreignKey({
      name: "fk_legal_entity_profiles_profile",
      columns: [table.userId, table.profileType],
      foreignColumns: [profiles.userId, profiles.type],
    }).onDelete("cascade"),
  ],
);
