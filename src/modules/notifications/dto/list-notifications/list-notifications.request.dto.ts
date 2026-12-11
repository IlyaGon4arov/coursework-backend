import z from "zod";
import { notificationCategory } from "../../../../db/schemas/index.js";
import { paginationQuerySchema } from "../../../../shared/index.js";

export const listNotificationsRequestQuerySchema = paginationQuerySchema.extend({
  category: z.enum(notificationCategory.enumValues).optional(),
});

export type ListNotificationsRequestQuery = z.infer<typeof listNotificationsRequestQuerySchema>;
