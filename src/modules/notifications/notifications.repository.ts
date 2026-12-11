import { InjectTransaction, type Transaction } from "@nestjs-cls/transactional";
import { Injectable } from "@nestjs/common";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import {
  DrizzleTx,
  type NotificationCategory,
  notifications,
  notificationSettings,
  type NotificationType,
} from "../../db/schemas/index.js";
import { getOffset, type Pagination } from "../../shared/index.js";

export interface NotificationData {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  jobPostId?: string;
  proposalId?: string;
  chatId?: string;
  reviewId?: string;
  invoiceId?: string;
}

const notificationFields = {
  id: notifications.id,
  type: notifications.type,
  title: notifications.title,
  message: notifications.message,
  jobPostId: notifications.jobPostId,
  proposalId: notifications.proposalId,
  chatId: notifications.chatId,
  reviewId: notifications.reviewId,
  readAt: notifications.readAt,
  createdAt: notifications.createdAt,
};

@Injectable()
export class NotificationsRepository {
  constructor(@InjectTransaction() private readonly db: Transaction<DrizzleTx>) {}

  async create(data: NotificationData) {
    const result = await this.db.insert(notifications).values(data).returning(notificationFields);
    return result[0]!;
  }

  async findMany({
    userId,
    types,
    page,
    limit,
  }: Pagination & { userId: string; types?: NotificationType[] }) {
    const where = and(
      eq(notifications.userId, userId),
      types ? inArray(notifications.type, types) : undefined,
    );
    const items = await this.db
      .select(notificationFields)
      .from(notifications)
      .where(where)
      .orderBy(desc(notifications.createdAt))
      .limit(limit)
      .offset(getOffset({ page, limit }));
    const total = await this.db.$count(notifications, where);
    return { items, total };
  }

  async countUnread({ userId, chatId }: { userId: string; chatId?: string }) {
    return await this.db.$count(
      notifications,
      and(
        eq(notifications.userId, userId),
        isNull(notifications.readAt),
        chatId ? eq(notifications.chatId, chatId) : undefined,
      ),
    );
  }

  async markAsRead({ userId, id, chatId }: { userId: string; id?: string; chatId?: string }) {
    await this.db
      .update(notifications)
      .set({ readAt: Temporal.Now.instant() })
      .where(
        and(
          eq(notifications.userId, userId),
          isNull(notifications.readAt),
          id ? eq(notifications.id, id) : undefined,
          chatId ? eq(notifications.chatId, chatId) : undefined,
        ),
      );
  }

  async findSettings(userId: string) {
    return await this.db
      .select({
        category: notificationSettings.category,
        email: notificationSettings.email,
        site: notificationSettings.site,
      })
      .from(notificationSettings)
      .where(eq(notificationSettings.userId, userId));
  }

  async saveSettings({
    userId,
    category,
    email,
    site,
  }: {
    userId: string;
    category: NotificationCategory;
    email: boolean;
    site: boolean;
  }) {
    await this.db
      .insert(notificationSettings)
      .values({ userId, category, email, site })
      .onConflictDoUpdate({
        target: [notificationSettings.userId, notificationSettings.category],
        set: { email, site },
      });
  }
}
