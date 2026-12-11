import z from "zod";
import { currency, profileType, role } from "../../../../db/schemas/index.js";

const dictionaryItemSchema = z.object({ id: z.uuid(), name: z.string() });

export const myProfileResponseBodySchema = z.object({
  userId: z.uuid(),
  email: z.email(),
  type: z.enum(profileType.enumValues),
  firstName: z.string().nullable(),
  lastName: z.string().nullable(),
  name: z.string().nullable(),
  avatarId: z.uuid().nullable(),
  city: dictionaryItemSchema.nullable(),
  description: z.string().nullable(),
  phone: z.string().nullable(),
  telegram: z.string().nullable(),
  website: z.string().nullable(),
  defaultViewMode: z.enum(role.enumValues),
  executor: z.object({
    rate: z.number().int().nullable(),
    currency: z.enum(currency.enumValues),
    specialization: dictionaryItemSchema.nullable(),
    categories: z.array(dictionaryItemSchema),
    skills: z.array(z.string()),
  }),
});
