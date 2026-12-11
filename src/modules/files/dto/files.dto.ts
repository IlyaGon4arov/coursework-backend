import { Dto, fileSchema } from "../../../shared/index.js";
import { uploadFileRequestBodySchema } from "./upload-file/upload-file.request.dto.js";

export const FILES_DTO = {
  upload: {
    request: {
      body: uploadFileRequestBodySchema,
    },
    response: {
      body: fileSchema,
    },
  },
} satisfies Record<string, Dto>;
