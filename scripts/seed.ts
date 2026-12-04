import { seed, readCatalog } from '../src/server/repository';
import { closeDb } from '../src/server/database';
await seed();
const c = await readCatalog();
console.log(
  `${c.products.length} produtos, ${c.skus.length} SKUs, ${c.packages.length} pacotes. Seed preserva registros existentes.`,
);
await closeDb();
