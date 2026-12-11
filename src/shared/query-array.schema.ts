import z from "zod";

export const queryArraySchema = <T extends z.ZodType<string, string>>(item: T) =>
  z.union([z.array(item), item.transform((value) => [value])]);
