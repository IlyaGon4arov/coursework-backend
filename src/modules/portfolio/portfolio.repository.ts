import { InjectTransaction, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import { and, desc, eq, inArray } from "drizzle-orm";
import { categories, DrizzleTx, portfolioWorks } from "../../db/schemas/index.js";
import { getOffset, type Pagination } from "../../shared/index.js";

export interface PortfolioWorkData {
  title: string;
  categoryId: string | null;
  imageId: string | null;
  link: string | null;
}

@Injectable()
export class PortfolioRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  async findByUserId({ userId, page, limit }: Pagination & { userId: string }) {
    const items = await this.selectWorks()
      .where(eq(portfolioWorks.userId, userId))
      .orderBy(desc(portfolioWorks.createdAt))
      .limit(limit)
      .offset(getOffset({ page, limit }));
    const total = await this.db.$count(portfolioWorks, eq(portfolioWorks.userId, userId));
    return { items, total };
  }

  async findById(id: string) {
    const result = await this.selectWorks().where(eq(portfolioWorks.id, id));
    return result[0];
  }

  async countOwned({ ids, userId }: { ids: string[]; userId: string }) {
    return await this.db.$count(
      portfolioWorks,
      and(inArray(portfolioWorks.id, ids), eq(portfolioWorks.userId, userId)),
    );
  }

  async create(data: PortfolioWorkData & { userId: string }) {
    const result = await this.db
      .insert(portfolioWorks)
      .values(data)
      .returning({ id: portfolioWorks.id });
    return result[0]!.id;
  }

  async update({
    id,
    userId,
    ...data
  }: Partial<PortfolioWorkData> & { id: string; userId: string }) {
    const result = await this.db
      .update(portfolioWorks)
      .set(data)
      .where(and(eq(portfolioWorks.id, id), eq(portfolioWorks.userId, userId)))
      .returning({ id: portfolioWorks.id });
    return result[0];
  }

  async delete({ id, userId }: { id: string; userId: string }) {
    const result = await this.db
      .delete(portfolioWorks)
      .where(and(eq(portfolioWorks.id, id), eq(portfolioWorks.userId, userId)))
      .returning({ id: portfolioWorks.id });
    return result[0];
  }

  private selectWorks() {
    return this.db
      .select({
        id: portfolioWorks.id,
        title: portfolioWorks.title,
        imageId: portfolioWorks.imageId,
        link: portfolioWorks.link,
        category: { id: categories.id, name: categories.name },
        createdAt: portfolioWorks.createdAt,
      })
      .from(portfolioWorks)
      .leftJoin(categories, eq(categories.id, portfolioWorks.categoryId))
      .$dynamic();
  }
}
