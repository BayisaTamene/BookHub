
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",

  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },

  datasource: {
    url: env("DATABASE_URL"),
    shadowDatabaseUrl: env("SHADOW_DATABASE_URL"),
  },

  // Enable support for externally managed tables.
  experimental: {
    externalTables: true,
  },

  // connect-pg-simple manages this table, not Prisma.
  tables: {
    external: ["public.session"],
  },
});
