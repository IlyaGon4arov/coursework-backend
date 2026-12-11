import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import { ApiBadRequestResponse, ApiNoContentResponse, ApiOkResponse } from "@nestjs/swagger";
import { errorResponseSchema } from "../../shared/index.js";
import { Auth, CurrentUser, type AccessTokenPayload } from "../auth/index.js";
import { NOTIFICATIONS_DTO } from "./dto/index.js";
import type { ListNotificationsRequestQuery } from "./dto/list-notifications/list-notifications.request.dto.js";
import type { SaveSettingsRequestBody } from "./dto/settings/settings.request.dto.js";
import { NotificationsService } from "./notifications.service.js";

@Auth()
@Controller("notifications")
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOkResponse({ standardSchema: NOTIFICATIONS_DTO.list.response.body })
  async findMany(
    @CurrentUser() user: AccessTokenPayload,
    @Query({ schema: NOTIFICATIONS_DTO.list.request.query }) query: ListNotificationsRequestQuery,
  ) {
    return await this.notificationsService.findMany({ userId: user.userId, ...query });
  }

  @Get("unread-count")
  @ApiOkResponse({ standardSchema: NOTIFICATIONS_DTO.unreadCount.response.body })
  async countUnread(@CurrentUser() user: AccessTokenPayload) {
    return { count: await this.notificationsService.countUnread({ userId: user.userId }) };
  }

  @Post("read")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  async markAllAsRead(@CurrentUser() user: AccessTokenPayload): Promise<void> {
    await this.notificationsService.markAsRead({ userId: user.userId });
  }

  @Post(":id/read")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  async markAsRead(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.notificationsService.markAsRead({ userId: user.userId, id });
  }

  @Get("settings")
  @ApiOkResponse({ standardSchema: NOTIFICATIONS_DTO.settings.response.body })
  async getSettings(@CurrentUser() user: AccessTokenPayload) {
    return await this.notificationsService.getSettings(user.userId);
  }

  @Put("settings")
  @ApiOkResponse({ standardSchema: NOTIFICATIONS_DTO.settings.response.body })
  @ApiBadRequestResponse({ standardSchema: errorResponseSchema })
  async saveSettings(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: NOTIFICATIONS_DTO.settings.request.body }) body: SaveSettingsRequestBody,
  ) {
    return await this.notificationsService.saveSettings({ userId: user.userId, ...body });
  }
}
