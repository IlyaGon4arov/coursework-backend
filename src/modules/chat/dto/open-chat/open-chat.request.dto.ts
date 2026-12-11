import z from "zod";

export const openChatRequestBodySchema = z.object({
  jobPostId: z.uuid(),
  executorId: z.uuid(),
});

export type OpenChatRequestBody = z.infer<typeof openChatRequestBodySchema>;
