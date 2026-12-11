import z from "zod";

export const updateProfileRequestBodySchema = z
  .object({
    firstName: z.string().trim().min(1).max(50),
    lastName: z.string().trim().min(1).max(50),
    name: z.string().trim().min(1).max(150),
    avatarId: z.uuid().nullable(),
    cityId: z.uuid().nullable(),
    description: z.string().trim().max(1000).nullable(),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[\d\s()-]{9,20}$/)
      .nullable(),
    telegram: z
      .string()
      .trim()
      .regex(/^@?\w{5,32}$/)
      .nullable(),
    website: z
      .string()
      .trim()
      .max(200)
      .regex(/^(https?:\/\/)?[^\s/:]+\.[^\s]{2,}$/)
      .nullable(),
  })
  .partial();

export type UpdateProfileRequestBody = z.infer<typeof updateProfileRequestBodySchema>;
