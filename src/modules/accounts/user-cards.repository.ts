import { InjectTransaction, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import { eq, inArray } from "drizzle-orm";
import {
  cities,
  DrizzleTx,
  humanProfiles,
  legalEntityProfiles,
  profiles,
  users,
} from "../../db/schemas/index.js";
import { userCardFields } from "./user-card.fields.js";

@Injectable()
export class UserCardsRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  async findByIds(userIds: string[]) {
    return await this.db
      .select({
        ...userCardFields,
        description: profiles.description,
        createdAt: profiles.createdAt,
      })
      .from(profiles)
      .innerJoin(users, eq(users.id, profiles.userId))
      .leftJoin(humanProfiles, eq(humanProfiles.userId, profiles.userId))
      .leftJoin(legalEntityProfiles, eq(legalEntityProfiles.userId, profiles.userId))
      .leftJoin(cities, eq(cities.id, profiles.cityId))
      .where(inArray(profiles.userId, userIds));
  }
}
