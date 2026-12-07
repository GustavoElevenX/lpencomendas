import { spawn } from 'node:child_process';
import { scryptSync } from 'node:crypto';
import { resolve } from 'node:path';
const salt = 'e2e-only-salt';
const child = spawn(
  process.execPath,
  ['node_modules/next/dist/bin/next', 'dev', '--hostname', '127.0.0.1', '--port', '3100'],
  {
    stdio: 'inherit',
    env: {
      ...process.env,
      DATABASE_URL: '',
      LOCAL_DB_PATH: resolve(`.data/e2e-${process.pid}.sqlite`),
      NEXT_DIST_DIR: '.next-e2e',
      // Deliberately differ from the browser's loopback IP to cover local alias handling.
      NEXT_PUBLIC_SITE_URL: 'http://localhost:3100',
      SESSION_SECRET: 'e2e-only-secret-that-is-longer-than-32-characters',
      ADMIN_PASSWORD_HASH: `${salt}:${scryptSync('E2E-Only-Password-2026!', salt, 64).toString('hex')}`,
    },
  },
);
process.on('SIGTERM', () => child.kill('SIGTERM'));
process.on('SIGINT', () => child.kill('SIGINT'));
child.on('exit', (code) => process.exit(code || 0));
