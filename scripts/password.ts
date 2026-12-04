import { createInterface } from 'node:readline/promises';
import { hashPassword } from '../src/server/security';
const prompt = createInterface({ input: process.stdin, output: process.stdout });
console.log('Execute em um terminal privado. A entrada de senha será visível.');
const password = await prompt.question('Nova senha administrativa (mínimo 12 caracteres): ');
if (password.length < 12) throw new Error('Use pelo menos 12 caracteres.');
console.log(`ADMIN_PASSWORD_HASH=${hashPassword(password)}`);
prompt.close();
