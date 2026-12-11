import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
} from "@nestjs/swagger";
import { errorResponseSchema, type Pagination } from "../../shared/index.js";
import { Auth, CurrentUser, type AccessTokenPayload } from "../auth/index.js";
import { ChatsService } from "./chats.service.js";
import { CHATS_DTO } from "./dto/index.js";
import type { ListChatsRequestQuery } from "./dto/list-chats/list-chats.request.dto.js";
import type { OpenChatRequestBody } from "./dto/open-chat/open-chat.request.dto.js";
import type { SendMessageRequestBody } from "./dto/send-message/send-message.request.dto.js";

@Auth()
@Controller("chats")
@ApiBadRequestResponse({ standardSchema: errorResponseSchema })
export class ChatsController {
  constructor(private readonly chatsService: ChatsService) {}

  @Get()
  @ApiOkResponse({ standardSchema: CHATS_DTO.list.response.body })
  async findMany(
    @CurrentUser() user: AccessTokenPayload,
    @Query({ schema: CHATS_DTO.list.request.query }) query: ListChatsRequestQuery,
  ) {
    return await this.chatsService.findMany({ ...query, userId: user.userId });
  }

  @Get("unread-count")
  @ApiOkResponse({ standardSchema: CHATS_DTO.unreadCount.response.body })
  async countUnread(@CurrentUser() user: AccessTokenPayload) {
    return { count: await this.chatsService.countUnread(user.userId) };
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({ standardSchema: CHATS_DTO.open.response.body })
  @ApiForbiddenResponse({ standardSchema: errorResponseSchema })
  @ApiNotFoundResponse({ standardSchema: errorResponseSchema })
  @ApiConflictResponse({ standardSchema: errorResponseSchema })
  async open(
    @CurrentUser() user: AccessTokenPayload,
    @Body({ schema: CHATS_DTO.open.request.body }) body: OpenChatRequestBody,
  ) {
    return await this.chatsService.open({ ...body, userId: user.userId });
  }

  @Get(":id")
  @ApiOkResponse({ standardSchema: CHATS_DTO.details.response.body })
  @ApiNotFoundResponse({ standardSchema: errorResponseSchema })
  async get(@CurrentUser() user: AccessTokenPayload, @Param("id", ParseUUIDPipe) id: string) {
    return await this.chatsService.get({ id, userId: user.userId });
  }

  @Get(":id/messages")
  @ApiOkResponse({ standardSchema: CHATS_DTO.messages.response.body })
  @ApiNotFoundResponse({ standardSchema: errorResponseSchema })
  async findMessages(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseUUIDPipe) id: string,
    @Query({ schema: CHATS_DTO.messages.request.query }) query: Pagination,
  ) {
    return await this.chatsService.findMessages({ ...query, id, userId: user.userId });
  }

  @Post(":id/messages")
  @ApiCreatedResponse({ standardSchema: CHATS_DTO.send.response.body })
  @ApiNotFoundResponse({ standardSchema: errorResponseSchema })
  async send(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseUUIDPipe) id: string,
    @Body({ schema: CHATS_DTO.send.request.body }) body: SendMessageRequestBody,
  ) {
    return await this.chatsService.send({ ...body, id, userId: user.userId });
  }

  @Post(":id/read")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiNotFoundResponse({ standardSchema: errorResponseSchema })
  async markAsRead(
    @CurrentUser() user: AccessTokenPayload,
    @Param("id", ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.chatsService.markAsRead({ id, userId: user.userId });
  }
}
