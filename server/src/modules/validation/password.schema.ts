import { z } from "zod";

export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current password is required.")
      .max(128, "Current password is invalid."),

    newPassword: z
      .string()
      .min(12, "New password must contain at least 12 characters.")
      .max(128, "New password cannot exceed 128 characters."),
  })
  .strict()
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from your current password.",
    path: ["newPassword"],
  });
