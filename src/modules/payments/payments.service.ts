import { Transactional } from "@nestjs-cls/transactional";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PaymentFakerService } from "../../infra/payment-faker/index.js";
import { NotificationsService } from "../notifications/index.js";
import { DAYS_TO_PAY, PLATFORM_FEE_RATE } from "./payments.constants.js";
import { PaymentsRepository } from "./payments.repository.js";
import { PayoutsService } from "./payouts.service.js";

const MINOR_UNITS = 100;

@Injectable()
export class PaymentsService {
  private readonly clientUrl: string;

  constructor(
    private readonly paymentsRepository: PaymentsRepository,
    private readonly payoutsService: PayoutsService,
    private readonly paymentFakerService: PaymentFakerService,
    private readonly notificationsService: NotificationsService,
    config: ConfigService,
  ) {
    this.clientUrl = config.getOrThrow<string>("CLIENT_URL");
  }

  async issueForAccepted(jobPostId: string) {
    const deal = await this.paymentsRepository.findDeal(jobPostId);
    return deal?.paymentType === "fixed"
      ? await this.createInvoice({ jobPostId, deal, amount: deal.price })
      : false;
  }

  async issueForSubmitted({ jobPostId, hours }: { jobPostId: string; hours?: number }) {
    const deal = await this.paymentsRepository.findDeal(jobPostId);
    if (!deal || (await this.paymentsRepository.findActiveInvoice(jobPostId))) {
      return false;
    }
    if (deal.paymentType === "per_hour" && !hours) {
      throw new BadRequestException("Worked hours are required");
    }
    const amount = deal.paymentType === "per_hour" ? deal.price * hours! : deal.price;
    return await this.createInvoice({ jobPostId, deal, amount });
  }

  async notifyIssued(jobPostId: string) {
    const invoice = await this.paymentsRepository.findActiveInvoice(jobPostId);
    if (invoice) {
      await this.notificationsService.notify({
        userId: invoice.payerId,
        type: "invoice_issued",
        title: "Виставлено рахунок",
        message: `Оплатіть ${invoice.amount} ₴ за замовлення «${invoice.title}»`,
        jobPostId,
        invoiceId: invoice.id,
      });
    }
  }

  async getForJobPost({ jobPostId, userId }: { jobPostId: string; userId: string }) {
    const invoice = await this.paymentsRepository.findActiveInvoice(jobPostId);
    if (!invoice) {
      return { invoice: null };
    }
    const { payerId, payeeId, jobPostId: _jobPostId, title: _title, ...data } = invoice;
    if (userId !== payerId && userId !== payeeId) {
      throw new ForbiddenException("Only the customer and the executor can see the invoice");
    }
    const attempt = await this.paymentsRepository.findLastAttempt(invoice.id);
    return {
      invoice: {
        ...data,
        lastAttemptStatus: attempt?.status ?? null,
        payout: userId === payeeId ? await this.payoutsService.findLast(invoice.id) : null,
      },
    };
  }

  @Transactional()
  async pay({ jobPostId, userId }: { jobPostId: string; userId: string }) {
    const invoice = await this.paymentsRepository.lockActiveInvoice(jobPostId);
    if (!invoice) {
      throw new NotFoundException("Invoice is not found");
    }
    if (invoice.payerId !== userId) {
      throw new ForbiddenException("Only the customer can pay the invoice");
    }
    if (invoice.status !== "pending") {
      throw new ConflictException("Invoice is already paid");
    }

    const attempt = await this.paymentsRepository.findLastAttempt(invoice.id);
    if (
      attempt?.status === "created" &&
      attempt.checkoutUrl &&
      (await this.isPaymentOpen(attempt.providerPaymentId!))
    ) {
      return { checkoutUrl: attempt.checkoutUrl };
    }

    const { paymentId, checkoutUrl } = await this.paymentFakerService.createPayment({
      amount: invoice.amount * MINOR_UNITS,
      currency: invoice.currency,
      description: invoice.title,
      returnUrl: `${this.clientUrl}/job-posts/${jobPostId}?payment=return`,
    });
    await this.paymentsRepository.createAttempt({
      invoiceId: invoice.id,
      provider: "fake",
      providerPaymentId: paymentId,
      checkoutUrl,
      amount: invoice.amount,
      currency: invoice.currency,
    });
    return { checkoutUrl };
  }

  async release(jobPostId: string) {
    const invoice = await this.paymentsRepository.lockActiveInvoice(jobPostId);
    if (!invoice) {
      return undefined;
    }
    if (invoice.status !== "paid") {
      throw new ConflictException("Invoice must be paid before the job is completed");
    }
    await this.paymentsRepository.updateInvoice({
      id: invoice.id,
      status: "released",
      releasedAt: Temporal.Now.instant(),
    });
    return invoice;
  }

  async handlePaymentSucceeded(providerPaymentId: string) {
    const invoice = await this.confirmPayment(providerPaymentId);
    if (invoice) {
      await this.notificationsService.notify({
        userId: invoice.payeeId,
        type: "invoice_paid",
        title: "Рахунок оплачено",
        message: `Замовник оплатив замовлення «${invoice.title}»`,
        jobPostId: invoice.jobPostId,
        invoiceId: invoice.id,
      });
    }
  }

  async handlePaymentFailed({
    providerPaymentId,
    reason,
  }: {
    providerPaymentId: string;
    reason: string;
  }) {
    const attempt = await this.paymentsRepository.findOpenAttempt(providerPaymentId);
    if (attempt) {
      await this.paymentsRepository.finishAttempt({
        id: attempt.id,
        status: "failed",
        failureReason: reason,
      });
    }
  }

  async handleRefundSucceeded(providerRefundId: string) {
    const refund = await this.paymentsRepository.completeRefund(providerRefundId);
    if (!refund) {
      return;
    }
    const invoice = await this.paymentsRepository.findInvoice(refund.invoiceId);
    await this.notificationsService.notify({
      userId: invoice.payerId,
      type: "refund_completed",
      title: "Кошти повернуто",
      message: `Повернуто повторну оплату ${refund.amount} ₴ за замовлення «${invoice.title}»`,
      jobPostId: invoice.jobPostId,
      invoiceId: invoice.id,
    });
  }

  @Transactional()
  private async confirmPayment(providerPaymentId: string) {
    const found = await this.paymentsRepository.findOpenAttempt(providerPaymentId);
    if (!found) {
      return undefined;
    }
    const invoice = await this.paymentsRepository.lockInvoice(found.invoiceId);
    const attempt = await this.paymentsRepository.findOpenAttempt(providerPaymentId);
    if (!attempt) {
      return undefined;
    }
    if (invoice.status !== "pending") {
      await this.paymentsRepository.finishAttempt({
        id: attempt.id,
        status: "cancelled",
        failureReason: "duplicate_payment",
      });
      const { refundId } = this.paymentFakerService.refund();
      await this.paymentsRepository.createRefund({
        invoiceId: invoice.id,
        paymentAttemptId: attempt.id,
        provider: "fake",
        providerRefundId: refundId,
        amount: attempt.amount,
        currency: attempt.currency,
        reason: "duplicate_payment",
        status: "processing",
      });
      return undefined;
    }
    await this.paymentsRepository.finishAttempt({ id: attempt.id, status: "succeeded" });
    await this.paymentsRepository.updateInvoice({
      id: invoice.id,
      status: "paid",
      paidAt: Temporal.Now.instant(),
    });
    return invoice;
  }

  private async createInvoice({
    jobPostId,
    deal,
    amount,
  }: {
    jobPostId: string;
    deal: NonNullable<Awaited<ReturnType<PaymentsRepository["findDeal"]>>>;
    amount: number;
  }) {
    const id = await this.paymentsRepository.createInvoice({
      jobPostId,
      payerId: deal.payerId,
      payeeId: deal.payeeId,
      amount,
      platformFee: Math.floor(amount * PLATFORM_FEE_RATE),
      currency: deal.currency,
      dueAt: Temporal.Now.instant().add({ hours: DAYS_TO_PAY * 24 }),
    });
    return id !== undefined;
  }

  private async isPaymentOpen(providerPaymentId: string) {
    try {
      await this.paymentFakerService.getPayment(providerPaymentId);
      return true;
    } catch (error) {
      if (error instanceof NotFoundException) {
        return false;
      }
      throw error;
    }
  }
}
