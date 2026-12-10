import "dotenv/config";
import { z } from "zod";

// Define the required environment variables and their validation rules.
const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  PORT: z.coerce.number().int().min(1).max(65535).default(5000),

  APP_DATABASE_URL: z
    .string()
    .url("APP_DATABASE_URL must be a valid database URL"),
  SESSION_SECRET: z
    .string()
    .min(32, "SESSION_SECRET must contain at least 32 characters."),

  RESEND_API_KEY: z.string().min(1, "RESEND_API_KEY is required."),

  EMAIL_FROM: z.string().min(1, "EMAIL_FROM is required."),

  CLIENT_URL: z.string().url("CLIENT_URL must be a valid URL."),
});

// Validate the environment variables.
const result = envSchema.safeParse(process.env);

// Stop the application if the configuration is invalid.
if (!result.success) {
  console.error("Invalid environment configuration:");
  console.error(result.error.flatten().fieldErrors);
  process.exit(1);
}

// Export the validated configuration.
export const env = result.data;
