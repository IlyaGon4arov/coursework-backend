import z from "zod";
import { currency, jobPostStatus } from "../../../../db/schemas/index.js";
import { userCardSchema } from "../../../../shared/index.js";
import { messageResponseBodySchema } from "../message/message.response.dto.js";

export const chatResponseBodySchema = z.object({
  id: z.uuid(),
  interlocutor: userCardSchema.extend({ specialization: z.string().nullable() }),
  jobPost: z.object({
    id: z.uuid(),
    title: z.string(),
    status: z.enum(jobPostStatus.enumValues),
    price: z.number().int(),
    currency: z.enum(currency.enumValues),
    deadline: z.iso.date(),
    authorId: z.uuid(),
    executorId: z.uuid().nullable(),
  }),
  lastMessage: messageResponseBodySchema.nullable(),
  unreadCount: z.number().int(),
});
