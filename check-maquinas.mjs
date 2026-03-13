import { db } from './server/db.ts';
import { maquinas } from './drizzle/schema.ts';

(async () => {
  try {
    const lista = await db.select().from(maquinas);
    console.log('Máquinas cadastradas:', lista.length);
    console.log(JSON.stringify(lista, null, 2));
  } catch (error) {
    console.error('Erro ao buscar máquinas:', error);
  }
  process.exit(0);
})();
