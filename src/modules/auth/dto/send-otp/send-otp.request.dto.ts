import z from "zod";

export const sendOtpRequestBodySchema = z.object({
  email: z.email().toLowerCase(),
});

export type SendOtpRequestBody = z.infer<typeof sendOtpRequestBodySchema>;
