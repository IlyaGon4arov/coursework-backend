import { InjectTransaction, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import { and, desc, eq, inArray, isNotNull } from "drizzle-orm";
import {
  DrizzleTx,
  invoices,
  jobPosts,
  paymentAttempts,
  proposals,
  refunds,
} from "../../db/schemas/index.js";

const invoiceFields = {
  id: invoices.id,
  jobPostId: invoices.jobPostId,
  title: jobPosts.title,
  payerId: invoices.payerId,
  payeeId: invoices.payeeId,
  amount: invoices.amount,
  platformFee: invoices.platformFee,
  currency: invoices.currency,
  status: invoices.status,
  dueAt: invoices.dueAt,
  paidAt: invoices.paidAt,
  releasedAt: invoices.releasedAt,
};

@Injectable()
export class PaymentsRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  async findDeal(jobPostId: string) {
    const result = await this.db
      .select({
        payerId: jobPosts.authorId,
        payeeId: proposals.userId,
        title: jobPosts.title,
        paymentType: jobPosts.paymentType,
        price: proposals.price,
        currency: proposals.currency,
      })
      .from(jobPosts)
      .innerJoin(
        proposals,
        and(eq(proposals.jobPostId, jobPosts.id), isNotNull(proposals.acceptedAt)),
      )
      .where(eq(jobPosts.id, jobPostId));
    return result[0];
  }

  async createInvoice(data: typeof invoices.$inferInsert) {
    const result = await this.db
      .insert(invoices)
      .values(data)
      .onConflictDoNothing()
      .returning({ id: invoices.id });
    return result[0]?.id;
  }

  async findActiveInvoice(jobPostId: string) {
    const result = await this.selectActiveInvoice(jobPostId);
    return result[0];
  }

  async lockActiveInvoice(jobPostId: string) {
    const result = await this.selectActiveInvoice(jobPostId).for("update", { of: invoices });
    return result[0];
  }

  async findInvoice(id: string) {
    const result = await this.selectInvoices().where(eq(invoices.id, id));
    return result[0]!;
  }

  async lockInvoice(id: string) {
    const result = await this.selectInvoices()
      .where(eq(invoices.id, id))
      .for("update", { of: invoices });
    return result[0]!;
  }

  async updateInvoice({ id, ...data }: Partial<typeof invoices.$inferInsert> & { id: string }) {
    await this.db.update(invoices).set(data).where(eq(invoices.id, id));
  }

  async createAttempt(data: typeof paymentAttempts.$inferInsert) {
    await this.db.insert(paymentAttempts).values(data);
  }

  async findLastAttempt(invoiceId: string) {
    const result = await this.db
      .select({
        status: paymentAttempts.status,
        providerPaymentId: paymentAttempts.providerPaymentId,
        checkoutUrl: paymentAttempts.checkoutUrl,
      })
      .from(paymentAttempts)
      .where(eq(paymentAttempts.invoiceId, invoiceId))
      .orderBy(desc(paymentAttempts.createdAt))
      .limit(1);
    return result[0];
  }

  async findOpenAttempt(providerPaymentId: string) {
    const result = await this.db
      .select({
        id: paymentAttempts.id,
        invoiceId: paymentAttempts.invoiceId,
        amount: paymentAttempts.amount,
        currency: paymentAttempts.currency,
      })
      .from(paymentAttempts)
      .where(
        and(
          eq(paymentAttempts.providerPaymentId, providerPaymentId),
          inArray(paymentAttempts.status, ["created", "processing"]),
        ),
      );
    return result[0];
  }

  async finishAttempt({
    id,
    status,
    failureReason,
  }: {
    id: string;
    status: "succeeded" | "failed" | "cancelled";
    failureReason?: string;
  }) {
    await this.db
      .update(paymentAttempts)
      .set({ status, failureReason, completedAt: Temporal.Now.instant() })
      .where(eq(paymentAttempts.id, id));
  }

  async createRefund(data: typeof refunds.$inferInsert) {
    await this.db.insert(refunds).values(data);
  }

  async completeRefund(providerRefundId: string) {
    const result = await this.db
      .update(refunds)
      .set({ status: "succeeded", completedAt: Temporal.Now.instant() })
      .where(and(eq(refunds.providerRefundId, providerRefundId), eq(refunds.status, "processing")))
      .returning({ invoiceId: refunds.invoiceId, amount: refunds.amount });
    return result[0];
  }

  private selectInvoices() {
    return this.db
      .select(invoiceFields)
      .from(invoices)
      .innerJoin(jobPosts, eq(jobPosts.id, invoices.jobPostId))
      .$dynamic();
  }

  private selectActiveInvoice(jobPostId: string) {
    return this.selectInvoices().where(
      and(
        eq(invoices.jobPostId, jobPostId),
        inArray(invoices.status, ["pending", "paid", "released"]),
      ),
    );
  }
}
