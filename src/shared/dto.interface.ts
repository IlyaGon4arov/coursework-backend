import z from "zod";

export type Dto = {
  request?: {
    params?: z.ZodObject;
    query?: z.ZodObject;
    body?: z.ZodObject | z.ZodUnion;
  };
  response?: {
    body: z.ZodObject | z.ZodUnion | z.ZodArray;
  };
};
