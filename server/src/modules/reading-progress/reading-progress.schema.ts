import { z } from "zod";

// Validate the reading position submitted by the reader.
// Exactly one position field must be provided.
export const updateReadingProgressSchema = z
  .object({
    currentPage: z.number().int().positive().optional(),
    currentCfi: z.string().trim().min(1).max(10000).optional(),
  })
  .refine(
    (data) =>
      (data.currentPage !== undefined) !== (data.currentCfi !== undefined),
    {
      message: "Provide either currentPage or currentCfi, but not both.",
    },
  );
