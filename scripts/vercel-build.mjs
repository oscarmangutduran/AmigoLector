import { execSync } from 'node:child_process';

const run = (cmd, extraEnv = {}) => {
  console.log(`[vercel-build] $ ${cmd}`);
  execSync(cmd, {
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  });
};

run('npx prisma generate --schema=serve/prisma/schema.prisma');

const dbUrl = (process.env.DATABASE_URL || '').trim();
if (dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://')) {
  console.log('[vercel-build] Sincronizando esquema Prisma con PostgreSQL...');
  run('npx prisma db push --schema=serve/prisma/schema.prisma --skip-generate');
} else {
  console.log('[vercel-build] DATABASE_URL de PostgreSQL no definida; omitiendo prisma db push.');
}

run('npm ci --prefix client', { CI: '1', EXPO_NO_TELEMETRY: '1' });
run('npm run build:web --prefix client', { CI: '1', EXPO_NO_TELEMETRY: '1' });
