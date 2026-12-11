import z from "zod";

export const sendMessageRequestBodySchema = z
  .object({
    textMessage: z.string().trim().min(1).max(4000).nullable().default(null),
    attachmentIds: z.array(z.uuid()).max(10).default([]),
  })
  .refine(({ textMessage, attachmentIds }) => textMessage !== null || attachmentIds.length > 0, {
    error: "Message must contain text or attachments",
  });

export type SendMessageRequestBody = z.infer<typeof sendMessageRequestBodySchema>;
