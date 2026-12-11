import z from "zod";
import { notificationType } from "../../../../db/schemas/index.js";
import { paginatedSchema } from "../../../../shared/index.js";

export const listNotificationsResponseBodySchema = paginatedSchema(
  z.object({
    id: z.uuid(),
    type: z.enum(notificationType.enumValues),
    title: z.string(),
    message: z.string(),
    jobPostId: z.uuid().nullable(),
    proposalId: z.uuid().nullable(),
    chatId: z.uuid().nullable(),
    reviewId: z.uuid().nullable(),
    readAt: z.iso.datetime().nullable(),
    createdAt: z.iso.datetime(),
  }),
);
