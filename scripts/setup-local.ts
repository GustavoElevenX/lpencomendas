import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { hashPassword } from '../src/server/security';
if (existsSync('.env.local')) {
  console.log('.env.local já existe; nada foi alterado.');
  process.exit(0);
}
const password = randomBytes(18).toString('base64url');
const secret = randomBytes(48).toString('base64url');
mkdirSync('.data', { recursive: true });
writeFileSync(
  '.env.local',
  `SESSION_SECRET=${secret}\nADMIN_PASSWORD_HASH=${hashPassword(password)}\nNEXT_PUBLIC_SITE_URL=http://localhost:3000\n`,
  { mode: 0o600 },
);
writeFileSync(
  '.data/acesso-local.txt',
  `ACESSO LOCAL DE DESENVOLVIMENTO\nUsuário: deixe o e-mail vazio\nSenha: ${password}\nAltere antes de publicar; este arquivo não entra no Git.\n`,
  { mode: 0o600 },
);
console.log(
  'Configuração local criada. A senha fica somente em .data/acesso-local.txt. Reinicie o servidor se necessário.',
);
