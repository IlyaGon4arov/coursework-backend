import { Dto } from "../../../shared/index.js";
import { listNotificationsRequestQuerySchema } from "./list-notifications/list-notifications.request.dto.js";
import { listNotificationsResponseBodySchema } from "./list-notifications/list-notifications.response.dto.js";
import { saveSettingsRequestBodySchema } from "./settings/settings.request.dto.js";
import { settingsResponseBodySchema } from "./settings/settings.response.dto.js";
import { unreadCountResponseBodySchema } from "./unread-count/unread-count.response.dto.js";

export const NOTIFICATIONS_DTO = {
  list: {
    request: {
      query: listNotificationsRequestQuerySchema,
    },
    response: {
      body: listNotificationsResponseBodySchema,
    },
  },
  unreadCount: {
    response: {
      body: unreadCountResponseBodySchema,
    },
  },
  settings: {
    request: {
      body: saveSettingsRequestBodySchema,
    },
    response: {
      body: settingsResponseBodySchema,
    },
  },
} satisfies Record<string, Dto>;
