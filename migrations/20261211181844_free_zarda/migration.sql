CREATE TYPE "message_content_type" AS ENUM('common', 'voice');--> statement-breakpoint
CREATE TYPE "currency" AS ENUM('UAH', 'USD', 'EUR', 'PLN');--> statement-breakpoint
CREATE TYPE "file_purpose" AS ENUM('avatar', 'portfolio', 'job_attachment', 'message');--> statement-breakpoint
CREATE TYPE "invoice_status" AS ENUM('pending', 'paid', 'released', 'refunded', 'cancelled', 'expired');--> statement-breakpoint
CREATE TYPE "job_post_status" AS ENUM('draft', 'posted', 'in_progress', 'in_review', 'completed');--> statement-breakpoint
CREATE TYPE "notification_category" AS ENUM('proposals', 'messages', 'job_posts', 'reviews', 'recommendations');--> statement-breakpoint
CREATE TYPE "notification_type" AS ENUM('new_message', 'new_proposal', 'chosen_as_executor', 'new_review', 'job_post_status_changed', 'deadline_soon', 'recommended_job_post', 'invoice_issued', 'invoice_paid', 'payout_completed', 'payout_failed', 'refund_completed');--> statement-breakpoint
CREATE TYPE "payment_attempt_status" AS ENUM('created', 'processing', 'succeeded', 'failed', 'cancelled');--> statement-breakpoint
CREATE TYPE "payment_provider" AS ENUM('fake');--> statement-breakpoint
CREATE TYPE "payment_type" AS ENUM('fixed', 'per_hour');--> statement-breakpoint
CREATE TYPE "profile_type" AS ENUM('human', 'legal_entity');--> statement-breakpoint
CREATE TYPE "role" AS ENUM('executor', 'customer');--> statement-breakpoint
CREATE TYPE "transfer_status" AS ENUM('pending', 'processing', 'succeeded', 'failed');--> statement-breakpoint
CREATE TABLE "human_profiles" (
	"user_id" uuid PRIMARY KEY,
	"profile_type" "profile_type" GENERATED ALWAYS AS ('human'::profile_type) STORED,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "legal_entity_profiles" (
	"user_id" uuid PRIMARY KEY,
	"profile_type" "profile_type" GENERATED ALWAYS AS ('legal_entity'::profile_type) STORED,
	"name" text NOT NULL,
	"verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"user_id" uuid PRIMARY KEY,
	"type" "profile_type" NOT NULL,
	"avatar_id" uuid,
	"city_id" uuid,
	"default_view_mode" "role" DEFAULT 'customer'::"role" NOT NULL,
	"description" text,
	"phone" text,
	"telegram" text,
	"website" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_profiles_user_type" UNIQUE("user_id","type")
);
--> statement-breakpoint
CREATE TABLE "customer_profiles" (
	"user_id" uuid PRIMARY KEY,
	"verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "executor_profiles" (
	"user_id" uuid PRIMARY KEY,
	"rate" bigint,
	"currency" "currency" DEFAULT 'UAH'::"currency" NOT NULL,
	"specialization_id" uuid,
	"skills" text[] DEFAULT '{}'::text[] NOT NULL,
	"verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_executor_profiles_rate_positive" CHECK ("rate" is null or "rate" > 0)
);
--> statement-breakpoint
CREATE TABLE "executor_profiles_to_categories" (
	"executor_user_id" uuid,
	"category_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "executor_profiles_to_categories_pkey" PRIMARY KEY("executor_user_id","category_id")
);
--> statement-breakpoint
CREATE TABLE "portfolio_works" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"title" text NOT NULL,
	"category_id" uuid,
	"image_id" uuid,
	"link" text,
	"user_id" uuid NOT NULL,
	"verified_at" timestamp with time zone,
	"marked_as_favorite_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"email" text NOT NULL UNIQUE,
	"email_verified_at" timestamp with time zone,
	"last_login_at" timestamp with time zone,
	"last_online_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chat_participants" (
	"chat_id" uuid,
	"user_id" uuid,
	"last_read_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chat_participants_pkey" PRIMARY KEY("chat_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "chats" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"job_post_id" uuid NOT NULL,
	"executor_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_chats_job_post_executor" UNIQUE("job_post_id","executor_id")
);
--> statement-breakpoint
CREATE TABLE "message_attachments" (
	"message_id" uuid,
	"file_id" uuid,
	CONSTRAINT "message_attachments_pkey" PRIMARY KEY("message_id","file_id")
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"content_type" "message_content_type" DEFAULT 'common'::"message_content_type" NOT NULL,
	"text_message" text,
	"voice_message_file_id" uuid,
	"chat_id" uuid NOT NULL,
	"author_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"edited_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "chk_messages_content" CHECK (("content_type" = 'common' and "voice_message_file_id" is null) or ("content_type" = 'voice' and "text_message" is null and "voice_message_file_id" is not null))
);
--> statement-breakpoint
CREATE TABLE "job_post_attachments" (
	"job_post_id" uuid,
	"file_id" uuid,
	CONSTRAINT "job_post_attachments_pkey" PRIMARY KEY("job_post_id","file_id")
);
--> statement-breakpoint
CREATE TABLE "job_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"author_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"category_id" uuid NOT NULL,
	"tasks" text[] DEFAULT '{}'::text[] NOT NULL,
	"skills" text[] DEFAULT '{}'::text[] NOT NULL,
	"status" "job_post_status" NOT NULL,
	"views_count" integer DEFAULT 0 NOT NULL,
	"price" bigint NOT NULL,
	"currency" "currency" DEFAULT 'UAH'::"currency" NOT NULL,
	"payment_type" "payment_type" NOT NULL,
	"deadline" date NOT NULL,
	"published_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_job_posts_price_positive" CHECK ("price" > 0)
);
--> statement-breakpoint
CREATE TABLE "saved_job_posts" (
	"user_id" uuid,
	"job_post_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "saved_job_posts_pkey" PRIMARY KEY("user_id","job_post_id")
);
--> statement-breakpoint
CREATE TABLE "proposal_pinned_works" (
	"proposal_id" uuid,
	"portfolio_work_id" uuid,
	CONSTRAINT "proposal_pinned_works_pkey" PRIMARY KEY("proposal_id","portfolio_work_id")
);
--> statement-breakpoint
CREATE TABLE "proposals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"job_post_id" uuid NOT NULL,
	"price" bigint NOT NULL,
	"currency" "currency" DEFAULT 'UAH'::"currency" NOT NULL,
	"execution_days" integer NOT NULL,
	"message" text NOT NULL,
	"marked_as_favorite_at" timestamp with time zone,
	"accepted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_proposals_user_per_job_post" UNIQUE("user_id","job_post_id"),
	CONSTRAINT "chk_proposals_price_positive" CHECK ("price" > 0),
	CONSTRAINT "chk_proposals_execution_days_positive" CHECK ("execution_days" > 0)
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"job_post_id" uuid UNIQUE,
	"author_id" uuid,
	"executor_id" uuid NOT NULL,
	"mark" smallint NOT NULL,
	"quality_mark" smallint NOT NULL,
	"deadlines_mark" smallint NOT NULL,
	"communication_mark" smallint NOT NULL,
	"message" text,
	"is_public" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_reviews_mark_limits" CHECK ("mark" between 1 and 5),
	CONSTRAINT "chk_reviews_quality_mark_limits" CHECK ("quality_mark" between 1 and 5),
	CONSTRAINT "chk_reviews_deadlines_mark_limits" CHECK ("deadlines_mark" between 1 and 5),
	CONSTRAINT "chk_reviews_communication_mark_limits" CHECK ("communication_mark" between 1 and 5),
	CONSTRAINT "chk_reviews_not_self" CHECK ("author_id" != "executor_id")
);
--> statement-breakpoint
CREATE TABLE "invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"job_post_id" uuid NOT NULL,
	"payer_id" uuid NOT NULL,
	"payee_id" uuid NOT NULL,
	"amount" bigint NOT NULL,
	"platform_fee" bigint DEFAULT 0 NOT NULL,
	"currency" "currency" NOT NULL,
	"status" "invoice_status" DEFAULT 'pending'::"invoice_status" NOT NULL,
	"due_at" timestamp with time zone,
	"paid_at" timestamp with time zone,
	"released_at" timestamp with time zone,
	"refunded_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_invoices_amount_positive" CHECK ("amount" > 0),
	CONSTRAINT "chk_invoices_fee_limits" CHECK ("platform_fee" >= 0 and "platform_fee" < "amount"),
	CONSTRAINT "chk_invoices_not_self" CHECK ("payer_id" != "payee_id")
);
--> statement-breakpoint
CREATE TABLE "payment_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"invoice_id" uuid NOT NULL,
	"provider" "payment_provider" NOT NULL,
	"provider_payment_id" text,
	"checkout_url" text,
	"amount" bigint NOT NULL,
	"currency" "currency" NOT NULL,
	"status" "payment_attempt_status" DEFAULT 'created'::"payment_attempt_status" NOT NULL,
	"failure_reason" text,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_payment_attempts_provider_id" UNIQUE("provider","provider_payment_id"),
	CONSTRAINT "chk_payment_attempts_amount_positive" CHECK ("amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "payout_methods" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"provider" "payment_provider" NOT NULL,
	"provider_token" text NOT NULL,
	"card_last4" text NOT NULL,
	"card_brand" text,
	"card_exp_month" smallint,
	"card_exp_year" smallint,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_payout_methods_provider_token" UNIQUE("provider","provider_token"),
	CONSTRAINT "chk_payout_methods_last4" CHECK ("card_last4" ~ '^[0-9]{4}$'),
	CONSTRAINT "chk_payout_methods_card_exp" CHECK (("card_exp_month" is null and "card_exp_year" is null) or ("card_exp_month" between 1 and 12 and "card_exp_year" between 2000 and 2100))
);
--> statement-breakpoint
CREATE TABLE "payouts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"invoice_id" uuid NOT NULL,
	"payout_method_id" uuid NOT NULL,
	"provider" "payment_provider" NOT NULL,
	"provider_payout_id" text,
	"amount" bigint NOT NULL,
	"currency" "currency" NOT NULL,
	"status" "transfer_status" DEFAULT 'pending'::"transfer_status" NOT NULL,
	"failure_reason" text,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_payouts_provider_id" UNIQUE("provider","provider_payout_id"),
	CONSTRAINT "chk_payouts_amount_positive" CHECK ("amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "refunds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"invoice_id" uuid NOT NULL,
	"payment_attempt_id" uuid NOT NULL,
	"provider" "payment_provider" NOT NULL,
	"provider_refund_id" text,
	"amount" bigint NOT NULL,
	"currency" "currency" NOT NULL,
	"reason" text,
	"status" "transfer_status" DEFAULT 'pending'::"transfer_status" NOT NULL,
	"failure_reason" text,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_refunds_provider_id" UNIQUE("provider","provider_refund_id"),
	CONSTRAINT "chk_refunds_amount_positive" CHECK ("amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "webhook_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"provider" "payment_provider" NOT NULL,
	"event_id" text NOT NULL,
	"type" text NOT NULL,
	"payload" jsonb NOT NULL,
	"processed_at" timestamp with time zone,
	"error" text,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "uq_webhook_events_provider_event" UNIQUE("provider","event_id")
);
--> statement-breakpoint
CREATE TABLE "categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL UNIQUE,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cities" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL UNIQUE,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "specializations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"name" text NOT NULL UNIQUE,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "specializations_to_categories" (
	"specialization_id" uuid,
	"category_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "specializations_to_categories_pkey" PRIMARY KEY("specialization_id","category_id")
);
--> statement-breakpoint
CREATE TABLE "files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"path" text NOT NULL UNIQUE,
	"purpose" "file_purpose" NOT NULL,
	"original_name" text NOT NULL,
	"mime_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"uploaded_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_files_size_bytes_positive" CHECK ("size_bytes" >= 0)
);
--> statement-breakpoint
CREATE TABLE "notification_settings" (
	"user_id" uuid,
	"category" "notification_category",
	"email" boolean NOT NULL,
	"site" boolean NOT NULL,
	CONSTRAINT "notification_settings_pkey" PRIMARY KEY("user_id","category")
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"user_id" uuid NOT NULL,
	"type" "notification_type" NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"chat_id" uuid,
	"proposal_id" uuid,
	"job_post_id" uuid,
	"review_id" uuid,
	"invoice_id" uuid,
	"read_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chk_notifications_type_reference" CHECK (case
        when "type" = 'new_message' then "chat_id" is not null
        when "type" = 'new_proposal' then "proposal_id" is not null
        when "type" in ('chosen_as_executor', 'job_post_status_changed', 'deadline_soon', 'recommended_job_post') then "job_post_id" is not null
        when "type" = 'new_review' then "review_id" is not null
        when "type" in ('invoice_issued', 'invoice_paid', 'payout_completed', 'payout_failed', 'refund_completed') then "invoice_id" is not null
        else false
      end)
);
--> statement-breakpoint
CREATE INDEX "idx_profiles_avatar" ON "profiles" ("avatar_id");--> statement-breakpoint
CREATE INDEX "idx_profiles_city" ON "profiles" ("city_id");--> statement-breakpoint
CREATE INDEX "idx_executor_profiles_specialization" ON "executor_profiles" ("specialization_id");--> statement-breakpoint
CREATE INDEX "idx_executor_profiles_to_categories_category" ON "executor_profiles_to_categories" ("category_id");--> statement-breakpoint
CREATE INDEX "idx_portfolio_works_user" ON "portfolio_works" ("user_id");--> statement-breakpoint
CREATE INDEX "idx_portfolio_works_category" ON "portfolio_works" ("category_id");--> statement-breakpoint
CREATE INDEX "idx_portfolio_works_image" ON "portfolio_works" ("image_id");--> statement-breakpoint
CREATE INDEX "idx_chat_participants_user" ON "chat_participants" ("user_id");--> statement-breakpoint
CREATE INDEX "idx_chats_executor" ON "chats" ("executor_id");--> statement-breakpoint
CREATE INDEX "idx_message_attachments_file" ON "message_attachments" ("file_id");--> statement-breakpoint
CREATE INDEX "idx_messages_chat_created" ON "messages" ("chat_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "idx_messages_author" ON "messages" ("author_id");--> statement-breakpoint
CREATE INDEX "idx_messages_voice_file" ON "messages" ("voice_message_file_id");--> statement-breakpoint
CREATE INDEX "idx_job_post_attachments_file" ON "job_post_attachments" ("file_id");--> statement-breakpoint
CREATE INDEX "idx_job_posts_author" ON "job_posts" ("author_id");--> statement-breakpoint
CREATE INDEX "idx_job_posts_category" ON "job_posts" ("category_id");--> statement-breakpoint
CREATE INDEX "idx_job_posts_status" ON "job_posts" ("status");--> statement-breakpoint
CREATE INDEX "idx_saved_job_posts_job_post" ON "saved_job_posts" ("job_post_id");--> statement-breakpoint
CREATE INDEX "idx_proposal_pinned_works_portfolio_work" ON "proposal_pinned_works" ("portfolio_work_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_proposals_one_accepted_per_job_post" ON "proposals" ("job_post_id") WHERE "accepted_at" is not null;--> statement-breakpoint
CREATE INDEX "idx_proposals_job_post" ON "proposals" ("job_post_id");--> statement-breakpoint
CREATE INDEX "idx_reviews_executor" ON "reviews" ("executor_id");--> statement-breakpoint
CREATE INDEX "idx_reviews_author" ON "reviews" ("author_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_invoices_active_per_job" ON "invoices" ("job_post_id") WHERE "status" in ('pending', 'paid', 'released');--> statement-breakpoint
CREATE INDEX "idx_invoices_job_post" ON "invoices" ("job_post_id");--> statement-breakpoint
CREATE INDEX "idx_invoices_payer" ON "invoices" ("payer_id");--> statement-breakpoint
CREATE INDEX "idx_invoices_payee" ON "invoices" ("payee_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_payment_attempts_succeeded_per_invoice" ON "payment_attempts" ("invoice_id") WHERE "status" = 'succeeded';--> statement-breakpoint
CREATE INDEX "idx_payment_attempts_invoice" ON "payment_attempts" ("invoice_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_payout_methods_active_per_user" ON "payout_methods" ("user_id") WHERE "deleted_at" is null;--> statement-breakpoint
CREATE INDEX "idx_payout_methods_user" ON "payout_methods" ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_payouts_active_per_invoice" ON "payouts" ("invoice_id") WHERE "status" <> 'failed';--> statement-breakpoint
CREATE INDEX "idx_payouts_invoice" ON "payouts" ("invoice_id");--> statement-breakpoint
CREATE INDEX "idx_payouts_payout_method" ON "payouts" ("payout_method_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_refunds_active_per_invoice" ON "refunds" ("invoice_id") WHERE "status" <> 'failed';--> statement-breakpoint
CREATE INDEX "idx_refunds_invoice" ON "refunds" ("invoice_id");--> statement-breakpoint
CREATE INDEX "idx_refunds_payment_attempt" ON "refunds" ("payment_attempt_id");--> statement-breakpoint
CREATE INDEX "idx_webhook_events_unprocessed" ON "webhook_events" ("received_at") WHERE "processed_at" is null;--> statement-breakpoint
CREATE INDEX "idx_specializations_to_categories_category" ON "specializations_to_categories" ("category_id");--> statement-breakpoint
CREATE INDEX "idx_files_uploaded_by" ON "files" ("uploaded_by_id");--> statement-breakpoint
CREATE INDEX "idx_notifications_user_created" ON "notifications" ("user_id","created_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "idx_notifications_user_unread" ON "notifications" ("user_id") WHERE "read_at" is null;--> statement-breakpoint
CREATE INDEX "idx_notifications_chat" ON "notifications" ("chat_id") WHERE "chat_id" is not null;--> statement-breakpoint
CREATE INDEX "idx_notifications_proposal" ON "notifications" ("proposal_id") WHERE "proposal_id" is not null;--> statement-breakpoint
CREATE INDEX "idx_notifications_job_post" ON "notifications" ("job_post_id") WHERE "job_post_id" is not null;--> statement-breakpoint
CREATE INDEX "idx_notifications_review" ON "notifications" ("review_id") WHERE "review_id" is not null;--> statement-breakpoint
CREATE INDEX "idx_notifications_invoice" ON "notifications" ("invoice_id") WHERE "invoice_id" is not null;--> statement-breakpoint
ALTER TABLE "human_profiles" ADD CONSTRAINT "fk_human_profiles_profile" FOREIGN KEY ("user_id","profile_type") REFERENCES "profiles"("user_id","type") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "legal_entity_profiles" ADD CONSTRAINT "fk_legal_entity_profiles_profile" FOREIGN KEY ("user_id","profile_type") REFERENCES "profiles"("user_id","type") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_avatar_id_files_id_fkey" FOREIGN KEY ("avatar_id") REFERENCES "files"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_city_id_cities_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "customer_profiles" ADD CONSTRAINT "customer_profiles_user_id_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("user_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "executor_profiles" ADD CONSTRAINT "executor_profiles_user_id_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("user_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "executor_profiles" ADD CONSTRAINT "executor_profiles_specialization_id_specializations_id_fkey" FOREIGN KEY ("specialization_id") REFERENCES "specializations"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "executor_profiles_to_categories" ADD CONSTRAINT "executor_profiles_to_categories_jHQIENToYdcS_fkey" FOREIGN KEY ("executor_user_id") REFERENCES "executor_profiles"("user_id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "executor_profiles_to_categories" ADD CONSTRAINT "executor_profiles_to_categories_category_id_categories_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "portfolio_works" ADD CONSTRAINT "portfolio_works_category_id_categories_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "portfolio_works" ADD CONSTRAINT "portfolio_works_image_id_files_id_fkey" FOREIGN KEY ("image_id") REFERENCES "files"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "portfolio_works" ADD CONSTRAINT "portfolio_works_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "chat_participants" ADD CONSTRAINT "chat_participants_chat_id_chats_id_fkey" FOREIGN KEY ("chat_id") REFERENCES "chats"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "chat_participants" ADD CONSTRAINT "chat_participants_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "chats" ADD CONSTRAINT "chats_job_post_id_job_posts_id_fkey" FOREIGN KEY ("job_post_id") REFERENCES "job_posts"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "chats" ADD CONSTRAINT "chats_executor_id_users_id_fkey" FOREIGN KEY ("executor_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "message_attachments" ADD CONSTRAINT "message_attachments_message_id_messages_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "message_attachments" ADD CONSTRAINT "message_attachments_file_id_files_id_fkey" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_voice_message_file_id_files_id_fkey" FOREIGN KEY ("voice_message_file_id") REFERENCES "files"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_chat_id_chats_id_fkey" FOREIGN KEY ("chat_id") REFERENCES "chats"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_author_id_users_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "job_post_attachments" ADD CONSTRAINT "job_post_attachments_job_post_id_job_posts_id_fkey" FOREIGN KEY ("job_post_id") REFERENCES "job_posts"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "job_post_attachments" ADD CONSTRAINT "job_post_attachments_file_id_files_id_fkey" FOREIGN KEY ("file_id") REFERENCES "files"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "job_posts" ADD CONSTRAINT "job_posts_author_id_users_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "job_posts" ADD CONSTRAINT "job_posts_category_id_categories_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "saved_job_posts" ADD CONSTRAINT "saved_job_posts_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "saved_job_posts" ADD CONSTRAINT "saved_job_posts_job_post_id_job_posts_id_fkey" FOREIGN KEY ("job_post_id") REFERENCES "job_posts"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "proposal_pinned_works" ADD CONSTRAINT "proposal_pinned_works_proposal_id_proposals_id_fkey" FOREIGN KEY ("proposal_id") REFERENCES "proposals"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "proposal_pinned_works" ADD CONSTRAINT "proposal_pinned_works_portfolio_work_id_portfolio_works_id_fkey" FOREIGN KEY ("portfolio_work_id") REFERENCES "portfolio_works"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "proposals" ADD CONSTRAINT "proposals_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "proposals" ADD CONSTRAINT "proposals_job_post_id_job_posts_id_fkey" FOREIGN KEY ("job_post_id") REFERENCES "job_posts"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_job_post_id_job_posts_id_fkey" FOREIGN KEY ("job_post_id") REFERENCES "job_posts"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_author_id_users_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_executor_id_users_id_fkey" FOREIGN KEY ("executor_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_job_post_id_job_posts_id_fkey" FOREIGN KEY ("job_post_id") REFERENCES "job_posts"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_payer_id_users_id_fkey" FOREIGN KEY ("payer_id") REFERENCES "users"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_payee_id_users_id_fkey" FOREIGN KEY ("payee_id") REFERENCES "users"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "payment_attempts" ADD CONSTRAINT "payment_attempts_invoice_id_invoices_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "payout_methods" ADD CONSTRAINT "payout_methods_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_invoice_id_invoices_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "payouts" ADD CONSTRAINT "payouts_payout_method_id_payout_methods_id_fkey" FOREIGN KEY ("payout_method_id") REFERENCES "payout_methods"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_invoice_id_invoices_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_payment_attempt_id_payment_attempts_id_fkey" FOREIGN KEY ("payment_attempt_id") REFERENCES "payment_attempts"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "specializations_to_categories" ADD CONSTRAINT "specializations_to_categories_Fo2vL7Xv8cnU_fkey" FOREIGN KEY ("specialization_id") REFERENCES "specializations"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "specializations_to_categories" ADD CONSTRAINT "specializations_to_categories_category_id_categories_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "files" ADD CONSTRAINT "files_uploaded_by_id_users_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "notification_settings" ADD CONSTRAINT "notification_settings_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_chat_id_chats_id_fkey" FOREIGN KEY ("chat_id") REFERENCES "chats"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_proposal_id_proposals_id_fkey" FOREIGN KEY ("proposal_id") REFERENCES "proposals"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_job_post_id_job_posts_id_fkey" FOREIGN KEY ("job_post_id") REFERENCES "job_posts"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_review_id_reviews_id_fkey" FOREIGN KEY ("review_id") REFERENCES "reviews"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_invoice_id_invoices_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "invoices"("id") ON DELETE CASCADE;