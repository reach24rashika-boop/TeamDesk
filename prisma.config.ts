import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    // A placeholder keeps `prisma generate` usable before a local database is configured.
    // `migrate dev` still requires a real DATABASE_URL in the local .env file.
    url: process.env.DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5432/teamdesk",
  },
});
