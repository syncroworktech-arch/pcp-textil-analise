import { getDb } from './server/db';
import { montagens } from './drizzle/schema';
import { inArray } from 'drizzle-orm';

async function clean() {
  const db = await getDb();
  if (!db) {
    console.log('Erro db');
    return;
  }
  
  const list = await db.select().from(montagens);
  const seen = new Set();
  const toDelete = [];
  
  for (const item of list) {
    // Agrupamento de duplicatas pela boca e op iguais (referentes ao mesmo trabalho)
    const key = item.maquinaId + '-' + item.op + '-' + item.boca;
    if (seen.has(key)) {
      toDelete.push(item.id);
    } else {
      seen.add(key);
    }
  }
  
  if (toDelete.length > 0) {
    await db.delete(montagens).where(inArray(montagens.id, toDelete));
    console.log('Limpadas ' + toDelete.length + ' duplicatas!');
  } else {
    console.log('Sem duplicatas falsas na base de dados de montagens.');
  }
}

clean().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
