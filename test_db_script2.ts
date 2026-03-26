import { getDb } from './server/db';
import { montagens, registrosMontagem } from './drizzle/schema';
import * as fs from 'fs';

async function test() {
  const db = await getDb();
  if(!db) { console.log("NO DB"); return; }
  
  const allMontagens = await db.select().from(montagens);
  const out1 = allMontagens.map(m => ({ id: m.id, maquinaId: m.maquinaId, status: m.status, op: m.op, boca: m.boca, ativo: m.ativo, deletedAt: m.deletedAt }));
  
  const allRegs = await db.select().from(registrosMontagem);
  const out2 = allRegs.map(r => ({ id: r.id, maquinaId: r.maquinaId, status: r.status, tempo: r.tempoDecorridoSegundos }));
  
  fs.writeFileSync('C:\\tmp\\db_out.json', JSON.stringify({ montagens: out1, registros: out2 }, null, 2), 'utf8');
  process.exit(0);
}

test().catch(console.error);
