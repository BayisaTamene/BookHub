import { z } from "zod";

// Validate author details submitted by an administrator.
export const authorCreateSchema = z.object({
  name: z.string().trim().min(1, "Author name is required.").max(150),

  biography: z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === ""
        ? undefined
        : value,
    z.string().trim().max(5000).optional(),
  ),
});
