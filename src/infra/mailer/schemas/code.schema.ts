import z from "zod";

export const verificationCodeSchema = z.string().regex(/^\d{6}$/);
export type VerificationCodeInput = z.input<typeof verificationCodeSchema>;
