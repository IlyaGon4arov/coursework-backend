import z from "zod";
import { filePurpose } from "../../../../db/schemas/index.js";

export const uploadFileRequestBodySchema = z.object({
  purpose: z.enum(filePurpose.enumValues),
});

export type UploadFileRequestBody = z.infer<typeof uploadFileRequestBodySchema>;
