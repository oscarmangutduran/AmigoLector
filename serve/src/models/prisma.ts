import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  __amigoLectorPrisma?: PrismaClient;
};

const datasourceUrl = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;

const prisma =
  globalForPrisma.__amigoLectorPrisma ??
  new PrismaClient(
    datasourceUrl
      ? {
          datasources: {
            db: { url: datasourceUrl },
          },
        }
      : undefined
  );

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__amigoLectorPrisma = prisma;
}

export default prisma;
