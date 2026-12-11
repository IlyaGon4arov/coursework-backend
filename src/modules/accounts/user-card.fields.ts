import { sql } from "drizzle-orm";
import {
  cities,
  humanProfiles,
  legalEntityProfiles,
  profiles,
  users,
} from "../../db/schemas/index.js";

export const userName = sql<string>`coalesce(${legalEntityProfiles.name}, concat_ws(' ', ${humanProfiles.firstName}, ${humanProfiles.lastName}))`;

export const isUserOnline = sql<boolean>`${users.lastOnlineAt} > now() - interval '2 minutes'`;

export const userCardFields = {
  userId: profiles.userId,
  name: userName,
  avatarId: profiles.avatarId,
  city: cities.name,
  isOnline: isUserOnline,
};
