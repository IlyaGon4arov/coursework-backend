import z from "zod";
import { fileSchema } from "../../../../shared/index.js";

export const messageResponseBodySchema = z.object({
  id: z.uuid(),
  chatId: z.uuid(),
  authorId: z.uuid().nullable(),
  textMessage: z.string().nullable(),
  attachments: z.array(fileSchema),
  createdAt: z.iso.datetime(),
});
