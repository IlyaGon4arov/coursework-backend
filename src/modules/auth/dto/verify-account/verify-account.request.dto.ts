import z from "zod";

export const verifyAccountRequestBodySchema = z.object({
  email: z.email().toLowerCase(),
  code: z.string().regex(/^\d{6}$/, "Code must contain 6 digits"),
});

export type VerifyAccountRequestBody = z.infer<typeof verifyAccountRequestBodySchema>;
