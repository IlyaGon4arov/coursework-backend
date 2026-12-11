import { Dto, paginatedSchema } from "../../../shared/index.js";
import { createProposalRequestBodySchema } from "./create-proposal/create-proposal.request.dto.js";
import { listProposalsRequestQuerySchema } from "./list-proposals/list-proposals.request.dto.js";
import { myProposalsRequestQuerySchema } from "./my-proposals/my-proposals.request.dto.js";
import { myProposalResponseBodySchema } from "./my-proposals/my-proposals.response.dto.js";
import { proposalResponseBodySchema } from "./proposal/proposal.response.dto.js";

export const PROPOSALS_DTO = {
  list: {
    request: {
      query: listProposalsRequestQuerySchema,
    },
    response: {
      body: paginatedSchema(proposalResponseBodySchema),
    },
  },
  my: {
    request: {
      query: myProposalsRequestQuerySchema,
    },
    response: {
      body: paginatedSchema(myProposalResponseBodySchema),
    },
  },
  create: {
    request: {
      body: createProposalRequestBodySchema,
    },
    response: {
      body: myProposalResponseBodySchema,
    },
  },
} satisfies Record<string, Dto>;
