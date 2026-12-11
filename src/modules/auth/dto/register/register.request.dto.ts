import z from "zod";
import { role } from "../../../../db/schemas/index.js";

const registerBaseSchema = z.object({
  email: z.email().toLowerCase(),
  defaultRole: z.enum(role.enumValues),
  termsAccepted: z.literal(true, { error: "Terms must be accepted" }),
});

const registerHumanSchema = registerBaseSchema.extend({
  type: z.literal("human"),
  firstName: z.string().trim().min(1).max(50),
  lastName: z.string().trim().min(1).max(50),
});

const registerLegalEntitySchema = registerBaseSchema.extend({
  type: z.literal("legal_entity"),
  name: z.string().trim().min(1).max(150),
});

export const registerRequestBodySchema = z.discriminatedUnion("type", [
  registerHumanSchema,
  registerLegalEntitySchema,
]);

export type RegisterRequestBody = z.infer<typeof registerRequestBodySchema>;
