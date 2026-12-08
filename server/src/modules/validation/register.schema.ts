import { z } from "zod";
import { passwordSchema } from "./password.schema.js";

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters.")
    .max(100, "Name cannot exceed 100 characters."),

  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please provide a valid email address.")
    .max(254, "Email cannot exceed 254 characters."),

  password: passwordSchema,
});
