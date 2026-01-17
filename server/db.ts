import { eq, desc, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, maquinas, ordensProducao, InsertMaquina, InsertOrdemProducao, produtos, InsertProduto, montagens, InsertMontagem, prioridades, InsertPrioridade } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getMaquinasPorUsuario(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(maquinas).where(eq(maquinas.userId, userId));
}

export async function criarMaquina(data: InsertMaquina) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(maquinas).values(data);
  return result;
}

export async function atualizarMaquina(id: number, data: Partial<InsertMaquina>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(maquinas).set(data).where(eq(maquinas.id, id));
}

export async function getOrdensPorMaquina(maquinaId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(ordensProducao).where(eq(ordensProducao.maquinaId, maquinaId)).orderBy(ordensProducao.sequencia);
}

export async function getOrdensPorUsuario(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(ordensProducao).where(eq(ordensProducao.userId, userId)).orderBy(ordensProducao.sequencia);
}

export async function criarOrdem(data: InsertOrdemProducao) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(ordensProducao).values(data);
  return result;
}

export async function atualizarOrdem(id: number, data: Partial<InsertOrdemProducao>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Remover o id do objeto de dados se existir
  const { id: _, ...updateData } = data as any;
  
  // Se não há dados para atualizar, apenas retornar sucesso
  if (Object.keys(updateData).length === 0) {
    return { success: true };
  }
  
  return await db.update(ordensProducao).set(updateData).where(eq(ordensProducao.id, id));
}

export async function removerOrdem(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.delete(ordensProducao).where(eq(ordensProducao.id, id));
}

// Alias para removerOrdem
export const deletarOrdem = removerOrdem;

// Buscar ordens similares por referência e cor de borracha para agrupamento inteligente
export async function buscarOrdensSimilares(userId: number, referencia: string, corBorracha?: string) {
  const db = await getDb();
  if (!db) return [];
  
  // Buscar ordens com mesma referência e cor de borracha (se fornecida)
  const condicoes = [eq(ordensProducao.userId, userId), eq(ordensProducao.referencia, referencia)];
  if (corBorracha) {
    condicoes.push(eq(ordensProducao.corBorracha, corBorracha));
  }
  
  return await db.select().from(ordensProducao)
    .where(and(...condicoes))
    .orderBy(ordensProducao.sequencia);
}

export async function getProdutosPorUsuario(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(produtos).where(and(eq(produtos.userId, userId), eq(produtos.ativo, true)));
}

export async function criarProduto(data: InsertProduto) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(produtos).values(data);
  return result;
}

export async function atualizarProduto(id: number, data: Partial<InsertProduto>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(produtos).set(data).where(eq(produtos.id, id));
}

export async function removerProduto(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(produtos).set({ ativo: false }).where(eq(produtos.id, id));
}

export async function getProdutoById(id: number) {
  const db = await getDb();
  if (!db) return null;
  // Não filtrar por ativo aqui - retornar o produto independentemente do status
  const result = await db.select().from(produtos).where(eq(produtos.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}


export async function getMontagensPorUsuario(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(montagens).where(and(eq(montagens.userId, userId), eq(montagens.ativo, true))).orderBy(montagens.prioridade);
}

export async function criarMontagem(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Converter strings ISO para Date objects
  const processedData: any = { ...data };
  if (typeof data.entrada === 'string' && data.entrada) {
    processedData.entrada = new Date(data.entrada);
  }
  if (typeof data.saida === 'string' && data.saida) {
    processedData.saida = new Date(data.saida);
  }
  if (typeof data.entrega === 'string' && data.entrega) {
    processedData.entrega = new Date(data.entrega);
  }
  
  const result = await db.insert(montagens).values(processedData);
  return result;
}

export async function atualizarMontagem(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Remover o id do objeto de dados
  const { id: _, ...updateData } = data;
  
  // Se não há dados para atualizar, apenas retornar sucesso
  if (Object.keys(updateData).length === 0) {
    return { success: true };
  }
  
  return await db.update(montagens).set(updateData).where(eq(montagens.id, id));
}

export async function removerMontagem(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.delete(montagens).where(eq(montagens.id, id));
}

// ============ PRIORIDADES ============

export async function getPrioridadesPorUsuario(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(prioridades)
    .where(eq(prioridades.userId, userId))
    .orderBy(prioridades.ordem);
}

export async function criarPrioridade(data: InsertPrioridade) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.insert(prioridades).values(data);
}

export async function atualizarPrioridade(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const { id: _, ...updateData } = data;
  
  if (Object.keys(updateData).length === 0) {
    return { success: true };
  }
  
  return await db.update(prioridades).set(updateData).where(eq(prioridades.id, id));
}

export async function removerPrioridade(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.delete(prioridades).where(eq(prioridades.id, id));
}

export async function limparPrioridadesDoDia(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.delete(prioridades)
    .where(eq(prioridades.userId, userId));
}


// Funções de Planilhas Word
export async function salvarPlanilhaWord(planilha: { userId: number; tipo: 'montagens' | 'relatorio' | 'prioridades'; nomeArquivo: string; urlArquivo: string }) {
  const db = await getDb();
  if (!db) throw new Error('Database not available');
  
  const { planilhasWord } = await import('../drizzle/schema');
  
  await db.insert(planilhasWord).values({
    userId: planilha.userId,
    tipo: planilha.tipo,
    nomeArquivo: planilha.nomeArquivo,
    urlArquivo: planilha.urlArquivo,
    dataGeracao: new Date(),
  });
}

export async function listarPlanilhasWord(userId: number) {
  const db = await getDb();
  if (!db) return [];
  
  const { planilhasWord } = await import('../drizzle/schema');
  
  // Buscar última planilha de cada tipo
  const result = await db
    .select()
    .from(planilhasWord)
    .where(eq(planilhasWord.userId, userId))
    .orderBy(desc(planilhasWord.dataGeracao));
  
  // Agrupar por tipo e pegar apenas a mais recente
  const porTipo = result.reduce((acc, p) => {
    if (!acc[p.tipo]) {
      acc[p.tipo] = p;
    }
    return acc;
  }, {} as Record<string, typeof result[0]>);
  
  return Object.values(porTipo);
}
