import z from "zod";
import { Dto, paginatedSchema, paginationQuerySchema } from "../../../shared/index.js";
import { chatResponseBodySchema } from "./chat/chat.response.dto.js";
import { listChatsRequestQuerySchema } from "./list-chats/list-chats.request.dto.js";
import { messageResponseBodySchema } from "./message/message.response.dto.js";
import { openChatRequestBodySchema } from "./open-chat/open-chat.request.dto.js";
import { sendMessageRequestBodySchema } from "./send-message/send-message.request.dto.js";

export const CHATS_DTO = {
  list: {
    request: {
      query: listChatsRequestQuerySchema,
    },
    response: {
      body: paginatedSchema(chatResponseBodySchema),
    },
  },
  unreadCount: {
    response: {
      body: z.object({ count: z.number().int() }),
    },
  },
  open: {
    request: {
      body: openChatRequestBodySchema,
    },
    response: {
      body: chatResponseBodySchema,
    },
  },
  details: {
    response: {
      body: chatResponseBodySchema,
    },
  },
  messages: {
    request: {
      query: paginationQuerySchema,
    },
    response: {
      body: paginatedSchema(messageResponseBodySchema),
    },
  },
  send: {
    request: {
      body: sendMessageRequestBodySchema,
    },
    response: {
      body: messageResponseBodySchema,
    },
  },
} satisfies Record<string, Dto>;
