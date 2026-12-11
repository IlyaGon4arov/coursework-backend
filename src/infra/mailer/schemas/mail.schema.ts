import z from "zod";

export const mailSchema = z.object({
  to: z.email(),
  subject: z.string().trim().min(1),
  text: z.string().trim().min(10),
});

export type Mail = z.infer<typeof mailSchema>;
