import { InjectTransaction, Transactional, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import { and, desc, eq, isNull, ne, notExists } from "drizzle-orm";
import { DrizzleTx, invoices, jobPosts, payoutMethods, payouts } from "../../db/schemas/index.js";

@Injectable()
export class PayoutsRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  async findMethod(userId: string) {
    const result = await this.db
      .select({
        id: payoutMethods.id,
        providerToken: payoutMethods.providerToken,
        cardLast4: payoutMethods.cardLast4,
        createdAt: payoutMethods.createdAt,
      })
      .from(payoutMethods)
      .where(and(eq(payoutMethods.userId, userId), isNull(payoutMethods.deletedAt)));
    return result[0];
  }

  @Transactional()
  async replaceMethod({
    userId,
    providerToken,
    cardLast4,
  }: {
    userId: string;
    providerToken: string;
    cardLast4: string;
  }) {
    const existing = await this.db.$count(
      payoutMethods,
      eq(payoutMethods.providerToken, providerToken),
    );
    if (existing > 0) {
      return;
    }
    await this.db
      .update(payoutMethods)
      .set({ deletedAt: Temporal.Now.instant() })
      .where(and(eq(payoutMethods.userId, userId), isNull(payoutMethods.deletedAt)));
    await this.db
      .insert(payoutMethods)
      .values({ userId, provider: "fake", providerToken, cardLast4 });
  }

  async create(data: typeof payouts.$inferInsert) {
    const result = await this.db
      .insert(payouts)
      .values(data)
      .onConflictDoNothing()
      .returning({ id: payouts.id });
    return result[0]?.id;
  }

  async markAsProcessing({ id, providerPayoutId }: { id: string; providerPayoutId: string }) {
    await this.db
      .update(payouts)
      .set({ status: "processing", providerPayoutId })
      .where(eq(payouts.id, id));
  }

  async finish({
    providerPayoutId,
    status,
    failureReason,
  }: {
    providerPayoutId: string;
    status: "succeeded" | "failed";
    failureReason?: string;
  }) {
    const result = await this.db
      .update(payouts)
      .set({ status, failureReason, completedAt: Temporal.Now.instant() })
      .where(and(eq(payouts.providerPayoutId, providerPayoutId), eq(payouts.status, "processing")))
      .returning({ id: payouts.id });
    return result[0] ? await this.findForNotification(result[0].id) : undefined;
  }

  async findLast(invoiceId: string) {
    const result = await this.db
      .select({
        status: payouts.status,
        amount: payouts.amount,
        cardLast4: payoutMethods.cardLast4,
        completedAt: payouts.completedAt,
      })
      .from(payouts)
      .innerJoin(payoutMethods, eq(payoutMethods.id, payouts.payoutMethodId))
      .where(eq(payouts.invoiceId, invoiceId))
      .orderBy(desc(payouts.createdAt))
      .limit(1);
    return result[0];
  }

  async findInvoicesToPayOut(payeeId: string) {
    return await this.db
      .select({
        id: invoices.id,
        jobPostId: invoices.jobPostId,
        title: jobPosts.title,
        payeeId: invoices.payeeId,
        amount: invoices.amount,
        platformFee: invoices.platformFee,
        currency: invoices.currency,
      })
      .from(invoices)
      .innerJoin(jobPosts, eq(jobPosts.id, invoices.jobPostId))
      .where(
        and(
          eq(invoices.payeeId, payeeId),
          eq(invoices.status, "released"),
          notExists(
            this.db
              .select({ id: payouts.id })
              .from(payouts)
              .where(and(eq(payouts.invoiceId, invoices.id), ne(payouts.status, "failed"))),
          ),
        ),
      );
  }

  private async findForNotification(id: string) {
    const result = await this.db
      .select({
        amount: payouts.amount,
        invoiceId: invoices.id,
        jobPostId: invoices.jobPostId,
        payeeId: invoices.payeeId,
        title: jobPosts.title,
      })
      .from(payouts)
      .innerJoin(invoices, eq(invoices.id, payouts.invoiceId))
      .innerJoin(jobPosts, eq(jobPosts.id, invoices.jobPostId))
      .where(eq(payouts.id, id));
    return result[0];
  }
}
