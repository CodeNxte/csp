import 'dotenv/config';
import { defineConfig } from 'prisma/config';
import { resolveDatabaseConfig } from './src/server/db/database-config';

const databaseConfig = resolveDatabaseConfig();
process.env.DATABASE_URL = databaseConfig.databaseUrl;
process.env.DIRECT_URL = databaseConfig.directUrl;

/**
 * Prisma config file (new config system).
 *
 * Replaces `package.json#prisma`, which is deprecated from Prisma 6 and removed
 * in Prisma 7 (see https://pris.ly/prisma-config).
 *
 * Note: when this file is present, the Prisma CLI no longer auto-loads `.env`,
 * so the dotenv import above keeps the database connection variables available
 * to every CLI command (migrate, seed, studio).
 */
export default defineConfig({
  /** Explicit schema location (previously the CLI's implicit default). */
  schema: 'prisma/schema.prisma',
  /**
   * Database seeding - runs `prisma db seed` / `npm run prisma:seed`.
   * Mirrors the previous `package.json#prisma.seed` command exactly.
   */
  migrations: {
    seed: 'tsx prisma/seed.ts',
  },
});
