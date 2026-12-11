import type { NotificationCategory, NotificationType } from "../../db/schemas/index.js";

export const CATEGORY_BY_TYPE: Record<NotificationType, NotificationCategory> = {
  new_proposal: "proposals",
  chosen_as_executor: "proposals",
  new_message: "messages",
  job_post_status_changed: "job_posts",
  deadline_soon: "job_posts",
  invoice_issued: "job_posts",
  invoice_paid: "job_posts",
  payout_completed: "job_posts",
  payout_failed: "job_posts",
  refund_completed: "job_posts",
  new_review: "reviews",
  recommended_job_post: "recommendations",
};

export const DEFAULT_SETTINGS: Record<NotificationCategory, { email: boolean; site: boolean }> = {
  proposals: { email: true, site: true },
  messages: { email: true, site: true },
  job_posts: { email: false, site: true },
  reviews: { email: true, site: true },
  recommendations: { email: false, site: true },
};
