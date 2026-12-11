import { Injectable } from "@nestjs/common";
import {
  notificationCategory,
  notificationType,
  type NotificationCategory,
} from "../../db/schemas/index.js";
import { MailerService } from "../../infra/mailer/mailer.service.js";
import type { Pagination } from "../../shared/index.js";
import { RealtimeGateway } from "../realtime/index.js";
import { UsersService } from "../users/index.js";
import { CATEGORY_BY_TYPE, DEFAULT_SETTINGS } from "./notifications.constants.js";
import { NotificationsRepository, type NotificationData } from "./notifications.repository.js";

@Injectable()
export class NotificationsService {
  constructor(
    private readonly notificationsRepository: NotificationsRepository,
    private readonly realtimeGateway: RealtimeGateway,
    private readonly mailerService: MailerService,
    private readonly usersService: UsersService,
  ) {}

  async notify(data: NotificationData) {
    const settings = await this.getSettings(data.userId);
    const { email, site } = settings.find(
      ({ category }) => category === CATEGORY_BY_TYPE[data.type],
    )!;

    if (site) {
      const notification = await this.notificationsRepository.create(data);
      this.realtimeGateway.emit({
        userId: data.userId,
        event: "notification",
        data: notification,
      });
    }
    if (email) {
      await this.mailerService.create({
        to: await this.usersService.getEmail(data.userId),
        template: "notification",
        contentArgs: [{ title: data.title, message: data.message }],
      });
    }
  }

  async findMany({
    category,
    ...input
  }: Pagination & { userId: string; category?: NotificationCategory }) {
    const types = category
      ? notificationType.enumValues.filter((type) => CATEGORY_BY_TYPE[type] === category)
      : undefined;
    return await this.notificationsRepository.findMany({ ...input, types });
  }

  async countUnread(input: { userId: string; chatId?: string }) {
    return await this.notificationsRepository.countUnread(input);
  }

  async markAsRead(input: { userId: string; id?: string; chatId?: string }) {
    await this.notificationsRepository.markAsRead(input);
  }

  async getSettings(userId: string) {
    const saved = await this.notificationsRepository.findSettings(userId);
    return notificationCategory.enumValues.map(
      (category) =>
        saved.find((settings) => settings.category === category) ?? {
          category,
          ...DEFAULT_SETTINGS[category],
        },
    );
  }

  async saveSettings(input: {
    userId: string;
    category: NotificationCategory;
    email: boolean;
    site: boolean;
  }) {
    await this.notificationsRepository.saveSettings(input);
    return await this.getSettings(input.userId);
  }
}
