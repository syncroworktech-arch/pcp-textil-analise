import { getDb } from './server/db';
import { montagens, registrosMontagem } from './drizzle/schema';

async function test() {
  const db = await getDb();
  if(!db) { console.log("NO DB"); return; }
  
  const allMontagens = await db.select().from(montagens);
  console.log("Montagens in DB:");
  console.log(allMontagens.map(m => ({ id: m.id, maquinaId: m.maquinaId, status: m.status, op: m.op, boca: m.boca, ativo: m.ativo, deletedAt: m.deletedAt })));
  
  const allRegs = await db.select().from(registrosMontagem);
  console.log("\nRegistros:");
  console.log(allRegs.map(r => ({ id: r.id, maquinaId: r.maquinaId, status: r.status, tempo: r.tempoDecorridoSegundos })));
  
  process.exit(0);
}

test().catch(console.error);
