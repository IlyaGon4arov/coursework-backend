import { InjectTransaction, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import { asc, count, desc, eq, ilike, sql } from "drizzle-orm";
import {
  categories,
  cities,
  DrizzleTx,
  executorProfiles,
  executorProfilesToCategories,
  specializations,
} from "../../db/schemas/index.js";

@Injectable()
export class DictionariesRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  async findCities({ search, limit }: { search?: string; limit: number }) {
    return await this.db
      .select({ id: cities.id, name: cities.name })
      .from(cities)
      .where(search ? ilike(cities.name, `${search}%`) : undefined)
      .orderBy(asc(cities.name))
      .limit(limit);
  }

  async findSpecializations() {
    return await this.db
      .select({ id: specializations.id, name: specializations.name })
      .from(specializations)
      .orderBy(asc(specializations.name));
  }

  async findCategories() {
    const executorsCount = count(executorProfilesToCategories.executorUserId);

    return await this.db
      .select({ id: categories.id, name: categories.name, executorsCount })
      .from(categories)
      .leftJoin(
        executorProfilesToCategories,
        eq(executorProfilesToCategories.categoryId, categories.id),
      )
      .groupBy(categories.id)
      .orderBy(desc(executorsCount), asc(categories.name));
  }

  async findPopularSkills({ search, limit }: { search?: string; limit: number }) {
    const skills = this.db
      .select({ name: sql<string>`unnest(${executorProfiles.skills})`.as("name") })
      .from(executorProfiles)
      .as("skills");

    return await this.db
      .select({ name: skills.name })
      .from(skills)
      .where(search ? ilike(skills.name, `${search}%`) : undefined)
      .groupBy(skills.name)
      .orderBy(desc(count()), asc(skills.name))
      .limit(limit);
  }
}
