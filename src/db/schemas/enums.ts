import { pgEnum } from "drizzle-orm/pg-core";

export const role = pgEnum("role", ["executor", "customer"]);
export const profileType = pgEnum("profile_type", ["human", "legal_entity"]);
export const currency = pgEnum("currency", ["UAH", "USD", "EUR", "PLN"]);
export const jobPostStatus = pgEnum("job_post_status", [
  "draft",
  "posted",
  "in_progress",
  "in_review",
  "completed",
]);
export const paymentType = pgEnum("payment_type", ["fixed", "per_hour"]);
export const notificationType = pgEnum("notification_type", [
  "new_message",
  "new_proposal",
  "chosen_as_executor",
  "new_review",
  "job_post_status_changed",
  "deadline_soon",
  "recommended_job_post",
  "invoice_issued",
  "invoice_paid",
  "payout_completed",
  "payout_failed",
  "refund_completed",
]);

export const notificationCategory = pgEnum("notification_category", [
  "proposals",
  "messages",
  "job_posts",
  "reviews",
  "recommendations",
]);
export const filePurpose = pgEnum("file_purpose", [
  "avatar",
  "portfolio",
  "job_attachment",
  "message",
]);

export const paymentProvider = pgEnum("payment_provider", ["fake"]);

export const invoiceStatus = pgEnum("invoice_status", [
  "pending",
  "paid",
  "released",
  "refunded",
  "cancelled",
  "expired",
]);

export const paymentAttemptStatus = pgEnum("payment_attempt_status", [
  "created",
  "processing",
  "succeeded",
  "failed",
  "cancelled",
]);

export const transferStatus = pgEnum("transfer_status", [
  "pending",
  "processing",
  "succeeded",
  "failed",
]);

export type Role = (typeof role.enumValues)[number];
export type JobPostStatus = (typeof jobPostStatus.enumValues)[number];
export type Currency = (typeof currency.enumValues)[number];
export type PaymentType = (typeof paymentType.enumValues)[number];
export type NotificationType = (typeof notificationType.enumValues)[number];
export type NotificationCategory = (typeof notificationCategory.enumValues)[number];
export type FilePurpose = (typeof filePurpose.enumValues)[number];
