import { z } from "zod";
import { passwordSchema } from "./password.schema.js";

// Validate the email submitted when requesting a password-reset link.
export const forgotPasswordSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Please provide a valid email address.")
      .max(254, "Email cannot exceed 254 characters."),
  })
  .strict();

// Validate the token and new password submitted from the reset link.
export const resetPasswordSchema = z
  .object({
    token: z
      .string()
      .length(64, "Reset token must contain exactly 64 characters.")
      .regex(/^[a-f0-9]{64}$/, "Reset token is invalid."),

    newPassword: passwordSchema,
  })
  .strict();
