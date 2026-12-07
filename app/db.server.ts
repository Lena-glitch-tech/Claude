import { PrismaClient } from "@prisma/client";
import { withConnectTimeout } from "./lib/db-url";

declare global {
  // eslint-disable-next-line no-var
  var prismaGlobal: PrismaClient | undefined;
}

const url = withConnectTimeout(process.env.DATABASE_URL);

// Reuse one client across HMR reloads in development.
const prisma = global.prismaGlobal ?? new PrismaClient(url && url !== process.env.DATABASE_URL ? { datasources: { db: { url } } } : undefined);
if (process.env.NODE_ENV !== "production") global.prismaGlobal = prisma;

export default prisma;
