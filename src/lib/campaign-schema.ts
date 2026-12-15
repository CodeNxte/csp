/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unused-vars */
import { z } from "zod";
export const campaignDraftSchema = z.record(z.string(), z.any());
