import { InjectTransaction, Transactional, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import { asc, eq, inArray } from "drizzle-orm";
import {
  categories,
  cities,
  DrizzleTx,
  executorProfiles,
  executorProfilesToCategories,
  humanProfiles,
  legalEntityProfiles,
  profiles,
  specializations,
  users,
} from "../../db/schemas/index.js";

export interface ProfileData {
  firstName?: string;
  lastName?: string;
  name?: string;
  avatarId?: string | null;
  cityId?: string | null;
  description?: string | null;
  phone?: string | null;
  telegram?: string | null;
  website?: string | null;
}

export interface ExecutorProfileData {
  specializationId: string;
  rate: number;
  categoryIds: string[];
  skills: string[];
}

@Injectable()
export class AccountsRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  async findById(userId: string) {
    const result = await this.db
      .select({
        userId: profiles.userId,
        email: users.email,
        type: profiles.type,
        firstName: humanProfiles.firstName,
        lastName: humanProfiles.lastName,
        name: legalEntityProfiles.name,
        avatarId: profiles.avatarId,
        city: { id: cities.id, name: cities.name },
        description: profiles.description,
        phone: profiles.phone,
        telegram: profiles.telegram,
        website: profiles.website,
        defaultViewMode: profiles.defaultViewMode,
        rate: executorProfiles.rate,
        currency: executorProfiles.currency,
        specialization: { id: specializations.id, name: specializations.name },
        skills: executorProfiles.skills,
      })
      .from(profiles)
      .innerJoin(users, eq(users.id, profiles.userId))
      .leftJoin(humanProfiles, eq(humanProfiles.userId, profiles.userId))
      .leftJoin(legalEntityProfiles, eq(legalEntityProfiles.userId, profiles.userId))
      .leftJoin(cities, eq(cities.id, profiles.cityId))
      .leftJoin(executorProfiles, eq(executorProfiles.userId, profiles.userId))
      .leftJoin(specializations, eq(specializations.id, executorProfiles.specializationId))
      .where(eq(profiles.userId, userId));
    return result[0];
  }

  async findExecutorCategories(userId: string) {
    return await this.db
      .select({ id: categories.id, name: categories.name })
      .from(executorProfilesToCategories)
      .innerJoin(categories, eq(categories.id, executorProfilesToCategories.categoryId))
      .where(eq(executorProfilesToCategories.executorUserId, userId))
      .orderBy(asc(categories.name));
  }

  async cityExists(id: string) {
    return (await this.db.$count(cities, eq(cities.id, id))) > 0;
  }

  async specializationExists(id: string) {
    return (await this.db.$count(specializations, eq(specializations.id, id))) > 0;
  }

  async countCategories(ids: string[]) {
    return await this.db.$count(categories, inArray(categories.id, ids));
  }

  @Transactional()
  async update({ userId, firstName, lastName, name, ...data }: ProfileData & { userId: string }) {
    await this.db
      .update(profiles)
      .set({ ...data, updatedAt: Temporal.Now.instant() })
      .where(eq(profiles.userId, userId));
    if (firstName !== undefined || lastName !== undefined) {
      await this.db
        .update(humanProfiles)
        .set({ firstName, lastName })
        .where(eq(humanProfiles.userId, userId));
    }
    if (name !== undefined) {
      await this.db
        .update(legalEntityProfiles)
        .set({ name })
        .where(eq(legalEntityProfiles.userId, userId));
    }
  }

  @Transactional()
  async updateExecutor({ userId, categoryIds, ...data }: ExecutorProfileData & { userId: string }) {
    await this.db
      .insert(executorProfiles)
      .values({ userId, ...data })
      .onConflictDoUpdate({ target: executorProfiles.userId, set: data });
    await this.db
      .delete(executorProfilesToCategories)
      .where(eq(executorProfilesToCategories.executorUserId, userId));
    await this.db
      .insert(executorProfilesToCategories)
      .values(categoryIds.map((categoryId) => ({ executorUserId: userId, categoryId })));
  }
}
