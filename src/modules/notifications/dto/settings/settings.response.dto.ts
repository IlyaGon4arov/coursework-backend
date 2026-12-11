import z from "zod";
import { saveSettingsRequestBodySchema } from "./settings.request.dto.js";

export const settingsResponseBodySchema = z.array(saveSettingsRequestBodySchema);
