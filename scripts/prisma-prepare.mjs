import { execSync } from "node:child_process";

const args = process.argv.slice(2);
const shouldPush = args.includes("--push");
const databaseUrl =
  process.env.DATABASE_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  process.env.POSTGRES_URL ||
  "";
const isVercel = Boolean(process.env.VERCEL);

const isPostgres =
  databaseUrl.startsWith("postgres://") ||
  databaseUrl.startsWith("postgresql://");

function run(cmd) {
  execSync(cmd, {
    stdio: "inherit",
    env: {
      ...process.env,
      ...(databaseUrl ? { DATABASE_URL: databaseUrl } : {}),
    },
  });
}

if (isVercel && !isPostgres) {
  console.error(
    "\n[MarginMind] Vercel deployment requires a PostgreSQL DATABASE_URL (Neon, Supabase, or Vercel Postgres).\n" +
      "Add Storage -> Neon/Postgres (or set DATABASE_URL=postgresql://...) in Vercel Project -> Settings -> Environment Variables, then redeploy.\n"
  );
  process.exit(1);
}

if (isPostgres) {
  console.log("[MarginMind] PostgreSQL detected -> generating Prisma Client from prisma/schema.postgresql.prisma");
  run("npx prisma generate --schema=prisma/schema.postgresql.prisma");

  if (shouldPush) {
    console.log("[MarginMind] Syncing PostgreSQL schema via prisma db push...");
    run("npx prisma db push --schema=prisma/schema.postgresql.prisma --skip-generate");
  }
} else {
  console.log("[MarginMind] Local SQLite mode -> generating Prisma Client from prisma/schema.prisma");
  run("npx prisma generate --schema=prisma/schema.prisma");
}
