import { Injectable } from "@nestjs/common";
import { DrizzleTx, users } from "../../db/schemas/index.js";
import { InjectTransaction, type Transaction } from "@nestjs-cls/transactional";
import { eq, inArray } from "drizzle-orm";

@Injectable()
export class UsersRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  async create({ email }: { email: string }) {
    const result = await this.db
      .insert(users)
      .values({ email })
      .onConflictDoNothing({ target: users.email })
      .returning();
    return result.at(0);
  }

  async findByEmail({ email, forUpdate }: { email: string; forUpdate: boolean }) {
    const query = this.db.select().from(users).where(eq(users.email, email)).limit(1);

    const result = await (forUpdate ? query.for("update") : query);
    return result[0];
  }

  async findEmail(userId: string) {
    const result = await this.db
      .select({ email: users.email })
      .from(users)
      .where(eq(users.id, userId));
    return result[0]?.email;
  }

  async updateLastOnline(userIds: string[]) {
    await this.db
      .update(users)
      .set({ lastOnlineAt: Temporal.Now.instant() })
      .where(inArray(users.id, userIds));
  }

  async verifyEmail({ userId }: { userId: string }) {
    await this.db
      .update(users)
      .set({ emailVerifiedAt: Temporal.Now.instant() })
      .where(eq(users.id, userId));
  }
}
