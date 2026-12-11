import { readFileSync } from "node:fs";
import { inArray } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle } from "drizzle-orm/node-postgres";
import {
  categories,
  cities,
  specializations,
  specializationsToCategories,
} from "../schemas/index.js";

type SpecializationSeed = { name: string; categories: string[] };

type Db = Pick<NodePgDatabase, "transaction">;

const readJson = <T>(file: string): T =>
  JSON.parse(readFileSync(new URL(`./data/${file}`, import.meta.url), "utf8")) as T;

export async function seed(db: Db) {
  const cityNames = readJson<string[]>("cities.json");
  const specializationSeeds = readJson<SpecializationSeed[]>("specializations.json");
  const categoryNames = [...new Set(specializationSeeds.flatMap((s) => s.categories))];

  await db.transaction(async (tx) => {
    await tx
      .insert(cities)
      .values(cityNames.map((name) => ({ name })))
      .onConflictDoNothing({ target: cities.name });

    await tx
      .insert(specializations)
      .values(specializationSeeds.map(({ name }) => ({ name })))
      .onConflictDoNothing({ target: specializations.name });

    await tx
      .insert(categories)
      .values(categoryNames.map((name) => ({ name })))
      .onConflictDoNothing({ target: categories.name });

    const specializationIds = new Map(
      (
        await tx
          .select({ id: specializations.id, name: specializations.name })
          .from(specializations)
          .where(
            inArray(
              specializations.name,
              specializationSeeds.map((s) => s.name),
            ),
          )
      ).map((row) => [row.name, row.id]),
    );

    const categoryIds = new Map(
      (
        await tx
          .select({ id: categories.id, name: categories.name })
          .from(categories)
          .where(inArray(categories.name, categoryNames))
      ).map((row) => [row.name, row.id]),
    );

    await tx
      .insert(specializationsToCategories)
      .values(
        specializationSeeds.flatMap((s) =>
          s.categories.map((category) => ({
            specializationId: specializationIds.get(s.name)!,
            categoryId: categoryIds.get(category)!,
          })),
        ),
      )
      .onConflictDoNothing();
  });

  return {
    cities: cityNames.length,
    specializations: specializationSeeds.length,
    categories: categoryNames.length,
  };
}

if (import.meta.main) {
  const db = drizzle(process.env.DATABASE_URL!);
  try {
    console.log("Seeded:", await seed(db));
  } finally {
    await db.$client.end();
  }
}
