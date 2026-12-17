import { execSync } from 'node:child_process';

execSync('npx prisma generate', { stdio: 'inherit' });

const dbUrl = process.env.DATABASE_URL?.trim() || '';
if (dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://')) {
  console.log('[vercel-build] Sincronizando esquema Prisma con PostgreSQL...');
  execSync('npx prisma db push --skip-generate', { stdio: 'inherit' });
} else {
  console.log('[vercel-build] DATABASE_URL de PostgreSQL no definida; omitiendo prisma db push.');
}

execSync('npx tsc', { stdio: 'inherit' });
