import z from "zod";
import { notificationCategory } from "../../../../db/schemas/index.js";

export const saveSettingsRequestBodySchema = z.object({
  category: z.enum(notificationCategory.enumValues),
  email: z.boolean(),
  site: z.boolean(),
});

export type SaveSettingsRequestBody = z.infer<typeof saveSettingsRequestBodySchema>;
