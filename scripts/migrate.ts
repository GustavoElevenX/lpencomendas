import { migrate, closeDb } from '../src/server/database';
await migrate();
console.log('Migrations aplicadas.');
await closeDb();
