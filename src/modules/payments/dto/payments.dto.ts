import z from "zod";
import { Dto } from "../../../shared/index.js";
import { invoiceResponseBodySchema } from "./invoice/invoice.response.dto.js";
import { payoutMethodResponseBodySchema } from "./payout-method/payout-method.response.dto.js";

export const PAYMENTS_DTO = {
  invoice: {
    response: {
      body: invoiceResponseBodySchema,
    },
  },
  pay: {
    response: {
      body: z.object({ checkoutUrl: z.url() }),
    },
  },
  payoutMethod: {
    response: {
      body: payoutMethodResponseBodySchema,
    },
  },
  setupPayoutMethod: {
    response: {
      body: z.object({ setupUrl: z.url() }),
    },
  },
} satisfies Record<string, Dto>;
