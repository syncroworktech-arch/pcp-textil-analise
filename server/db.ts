import "dotenv/config";
import { eq, desc, and, isNull, sql, inArray, gte, lte } from "drizzle-orm";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { InsertUser, users, maquinas, ordensProducao, InsertOrdemProducao, produtos, InsertProduto, montagens, InsertMontagem, prioridades, InsertPrioridade, historicoDecisoes, InsertHistoricoDecisao, padroesAlocacao, InsertPadraoAlocacao, regrasCompatibilidade, InsertRegraCompatibilidade, paradasMaquina, InsertParadaMaquina, perfilEmpresa, InsertPerfilEmpresa, operadoresMontagem, InsertOperadorMontagem, registrosMontagem, InsertRegistroMontagem, programacoes, InsertProgramacao } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;
let _client: ReturnType<typeof postgres> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      if (!_client) {
        // prepare:false é exigido pelo pooler do Supabase (modo transação).
        // Na Vercel cada função usa 1 conexão e a solta quando fica ociosa.
        _client = postgres(process.env.DATABASE_URL, {
          prepare: false,
          // Conexão com o Supabase sempre criptografada
          ...(process.env.DATABASE_URL.includes("supabase.co") ? { ssl: "require" as const } : {}),
          ...(process.env.VERCEL ? { max: 1, idle_timeout: 20 } : {}),
        });
      }
      _db = drizzle(_client);
    } catch (error) {
      console.error("[Database] Failed to connect:", error);
      _db = null;
    }
  } else if (!_db && !process.env.DATABASE_URL) {
    console.error("[Database] DATABASE_URL is missing!");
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

    await db.insert(users).values(values).onConflictDoUpdate({
      target: users.openId,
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

export async function atualizarPerfilUsuario(userId: number, data: { name?: string; email?: string }) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const updateSet: any = { updatedAt: new Date() };
  if (data.name !== undefined) updateSet.name = data.name;
  if (data.email !== undefined) updateSet.email = data.email;

  await db.update(users).set(updateSet).where(eq(users.id, userId));
  return { success: true };
}

export async function atualizarSenhaUsuario(userId: number, passwordHash: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(users)
    .set({ passwordHash, updatedAt: new Date() })
    .where(eq(users.id, userId));
  return { success: true };
}


// ============ MÁQUINAS (com soft delete) ============

export async function getMaquinasPorUsuario(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const result = await db.select().from(maquinas).where(
    and(eq(maquinas.userId, userId), isNull(maquinas.deletedAt))
  );

  return result.sort((a, b) => a.nome.localeCompare(b.nome, undefined, { numeric: true, sensitivity: 'base' }));
}

export async function criarMaquina(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(maquinas).values(data);
  return result;
}

export async function atualizarMaquina(id: number, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const { id: _, ...updateData } = data;
  return await db.update(maquinas).set(updateData).where(eq(maquinas.id, id));
}

// SOFT DELETE para máquinas
export async function removerMaquina(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(maquinas).set({ ativa: false, deletedAt: new Date() }).where(eq(maquinas.id, id));
}

export async function getMaquinaById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(maquinas).where(eq(maquinas.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

// ============ ORDENS DE PRODUÇÃO (com soft delete) ============

export async function getOrdensPorMaquina(maquinaId: number) {
  const db = await getDb();
  if (!db) return [];

  const maquina = await getMaquinaById(maquinaId);
  if (!maquina || !maquina.ativa || maquina.deletedAt !== null) {
    return [];
  }

  return await db.select().from(ordensProducao).where(
    and(eq(ordensProducao.maquinaId, maquinaId), isNull(ordensProducao.deletedAt))
  ).orderBy(ordensProducao.sequencia);
}

export async function getOrdensPorUsuario(userId: number) {
  const db = await getDb();
  if (!db) return [];

  const activeMaquinas = await getMaquinasPorUsuario(userId);
  const activeMaquinasIds = activeMaquinas.map(m => m.id);

  if (activeMaquinasIds.length === 0) return [];

  return await db.select().from(ordensProducao).where(
    and(
      eq(ordensProducao.userId, userId),
      isNull(ordensProducao.deletedAt),
      inArray(ordensProducao.maquinaId, activeMaquinasIds)
    )
  ).orderBy(ordensProducao.sequencia);
}

export async function getOrdensConcluidasHistorico(userId: number, inicio?: string, fim?: string) {
  const db = await getDb();
  if (!db) return [];

  const filters = [
    eq(ordensProducao.userId, userId),
    inArray(ordensProducao.status, ['CONCLUÍDO', 'FINALIZADO'])
  ];

  if (inicio) {
    // Filtrar por updatedAt (quando foi concluída), não createdAt (quando foi criada)
    filters.push(gte(ordensProducao.updatedAt, new Date(inicio)));
  }

  if (fim) {
    // Definir fim do dia
    const dataFim = new Date(fim);
    // Só estica até o fim do dia quando veio apenas a data (AAAA-MM-DD);
    // quando vem o instante completo, ele já é o limite certo no horário local.
    if (/^\d{4}-\d{2}-\d{2}$/.test(fim)) dataFim.setUTCHours(23, 59, 59, 999);
    filters.push(lte(ordensProducao.updatedAt, dataFim));
  }

  // Pega TODAS as ordens que já foram marcadas como concluídas, filtradas por data de conclusão
  return await db.select().from(ordensProducao).where(and(...filters)).orderBy(desc(ordensProducao.updatedAt));
}

export async function getOrdemById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(ordensProducao).where(eq(ordensProducao.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function criarOrdem(data: InsertOrdemProducao) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Converter strings de data para Date objects
  const dataParaInserir = {
    ...data,
    dataEntrada: data.dataEntrada ? new Date(data.dataEntrada as any) : null,
    dataSaida: data.dataSaida ? new Date(data.dataSaida as any) : null,
    dataEntrega: data.dataEntrega ? new Date(data.dataEntrega as any) : null,
  };

  const result = await db.insert(ordensProducao).values(dataParaInserir).returning({ id: ordensProducao.id });
  return result;
}

export async function atualizarOrdem(id: number, data: Partial<InsertOrdemProducao>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const { id: _, ...updateData } = data as any;

  // Converter strings de data para Date objects
  if (updateData.dataEntrada && typeof updateData.dataEntrada === 'string') {
    updateData.dataEntrada = new Date(updateData.dataEntrada);
  }
  if (updateData.dataSaida && typeof updateData.dataSaida === 'string') {
    updateData.dataSaida = new Date(updateData.dataSaida);
  }
  if (updateData.dataEntrega && typeof updateData.dataEntrega === 'string') {
    updateData.dataEntrega = new Date(updateData.dataEntrega);
  }

  if (Object.keys(updateData).length === 0) {
    return { success: true };
  }

  return await db.update(ordensProducao).set(updateData).where(eq(ordensProducao.id, id));
}

// SOFT DELETE: marca como excluída em vez de remover
export async function removerOrdem(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(ordensProducao).set({ deletedAt: new Date() }).where(eq(ordensProducao.id, id));
}

/**
 * Atualiza múltiplas ordens de uma vez (Bulk Update)
 * Essencial para reordenação de sequências sem sobrecarregar a rede
 */
export async function reordenarOrdensLote(userId: number, itens: { id: number; sequencia: number; maquinaId?: number }[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Executar em uma transação para garantir atomicidade
  return await db.transaction(async (tx) => {
    for (const item of itens) {
      const updateData: any = { sequencia: item.sequencia, updatedAt: new Date() };
      if (item.maquinaId !== undefined) updateData.maquinaId = item.maquinaId;
      
      await tx.update(ordensProducao)
        .set(updateData)
        .where(and(eq(ordensProducao.id, item.id), eq(ordensProducao.userId, userId)));
    }
    return { success: true };
  });
}

export const deletarOrdem = removerOrdem;

// Buscar ordens similares por referência e cor de borracha
export async function buscarOrdensSimilares(userId: number, referencia: string, corBorracha?: string) {
  const db = await getDb();
  if (!db) return [];

  const condicoes = [
    eq(ordensProducao.userId, userId),
    eq(ordensProducao.referencia, referencia),
    isNull(ordensProducao.deletedAt)
  ];
  if (corBorracha) {
    condicoes.push(eq(ordensProducao.corBorracha, corBorracha));
  }

  return await db.select().from(ordensProducao)
    .where(and(...condicoes))
    .orderBy(ordensProducao.sequencia);
}

// ============ PRODUTOS (com soft delete) ============

export async function getProdutosPorUsuario(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(produtos).where(
    and(eq(produtos.userId, userId), eq(produtos.ativo, true), isNull(produtos.deletedAt))
  );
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

// SOFT DELETE para produtos
export async function removerProduto(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(produtos).set({ ativo: false, deletedAt: new Date() }).where(eq(produtos.id, id));
}

export async function getProdutoById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(produtos).where(eq(produtos.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

// ============ MONTAGENS (com soft delete) ============

export async function getMontagensPorUsuario(userId: number) {
  const db = await getDb();
  if (!db) return [];

  const activeMaquinas = await getMaquinasPorUsuario(userId);
  const activeMaquinasIds = activeMaquinas.map(m => m.id);

  if (activeMaquinasIds.length === 0) return [];

  return await db.select().from(montagens).where(
    and(
      eq(montagens.userId, userId),
      eq(montagens.ativo, true),
      isNull(montagens.deletedAt),
      inArray(montagens.maquinaId, activeMaquinasIds)
    )
  ).orderBy(montagens.prioridade);
}

export async function getMontagemById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(montagens).where(eq(montagens.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function criarMontagem(data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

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

  const { id: _, ...updateData } = data;

  if (Object.keys(updateData).length === 0) {
    return { success: true };
  }

  return await db.update(montagens).set(updateData).where(eq(montagens.id, id));
}

export async function atualizarMontagemPorOp(op: string, maquinaId: number, boca: number | null | undefined, data: any) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const condicoes = [
    eq(montagens.op, op),
    eq(montagens.maquinaId, maquinaId),
    eq(montagens.ativo, true),
    isNull(montagens.deletedAt)
  ];

  if (boca !== undefined) {
    if (boca === null) {
      condicoes.push(isNull(montagens.boca));
    } else {
      condicoes.push(eq(montagens.boca, boca));
    }
  }

  const result = await db.update(montagens)
    .set({ ...data, updatedAt: new Date() })
    .where(and(...condicoes));

  return result;
}

// SOFT DELETE para montagens
export async function removerMontagem(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(montagens).set({ ativo: false, deletedAt: new Date() }).where(eq(montagens.id, id));
}

// ============ PRIORIDADES (com soft delete) ============

export async function getPrioridadesPorUsuario(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const activeMaquinas = await getMaquinasPorUsuario(userId);
  const activeMaquinasIds = activeMaquinas.map(m => m.id);

  if (activeMaquinasIds.length === 0) return [];

  return await db.select().from(prioridades)
    .where(
      and(
        eq(prioridades.userId, userId),
        isNull(prioridades.deletedAt),
        inArray(prioridades.tearId, activeMaquinasIds)
      )
    )
    .orderBy(prioridades.ordem);
}

export async function getPrioridadeById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(prioridades).where(eq(prioridades.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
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

// SOFT DELETE para prioridades
export async function removerPrioridade(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return await db.update(prioridades).set({ deletedAt: new Date() }).where(eq(prioridades.id, id));
}

export async function limparPrioridadesDoDia(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Soft delete em vez de hard delete
  return await db.update(prioridades)
    .set({ deletedAt: new Date() })
    .where(and(eq(prioridades.userId, userId), isNull(prioridades.deletedAt)));
}



// ============================================================
// FUNÇÕES DE IA - APRENDIZADO DE MÁQUINA
// ============================================================

/**
 * Registrar uma decisão de programação no histórico.
 * Chamada toda vez que o usuário confirma uma programação.
 */
export async function registrarDecisao(data: InsertHistoricoDecisao) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(historicoDecisoes).values(data);
  return result;
}

/**
 * Registrar edição manual no histórico da IA.
 * Chamada quando o usuário faz qualquer alteração manual nas planilhas.
 */
export async function registrarEdicaoManual(userId: number, data: {
  maquinaId: number;
  tearNome: string;
  bocaAtribuida: number;
  totalBocasMaquina: number;
  referencia: string;
  largura?: string;
  cor?: string;
  corBorracha?: string;
  metros?: number;
  cliente?: string;
  tipoProducao?: 'REPOSICAO' | 'MONTAGEM';
  tipoEdicao: string; // "reposicao_manual", "drag_drop", "edicao_campo", "nova_ordem"
  referenciasVizinhas?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Registrar no histórico como edição manual
  await db.insert(historicoDecisoes).values({
    userId,
    maquinaId: data.maquinaId,
    tearNome: data.tearNome,
    bocaAtribuida: data.bocaAtribuida,
    totalBocasMaquina: data.totalBocasMaquina,
    referencia: data.referencia,
    largura: data.largura,
    cor: data.cor,
    corBorracha: data.corBorracha,
    metros: data.metros,
    cliente: data.cliente,
    tipoProducao: data.tipoProducao || 'REPOSICAO',
    foiSugestaoIA: false,
    foiEdicaoManual: true,
    tipoEdicao: data.tipoEdicao,
    referenciasVizinhas: data.referenciasVizinhas,
  });

  // Atualizar padrão de alocação com a decisão manual
  await atualizarPadraoAlocacao(userId, {
    referencia: data.referencia,
    maquinaId: data.maquinaId,
    tearNome: data.tearNome,
    larguraPreferida: data.largura,
    corBorrachaPreferida: data.corBorracha,
  });

  return { success: true };
}

/**
 * Buscar histórico de decisões para uma referência específica.
 */
export async function buscarHistoricoDecisoes(userId: number, referencia?: string) {
  const db = await getDb();
  if (!db) return [];

  const condicoes = [eq(historicoDecisoes.userId, userId)];
  if (referencia) {
    condicoes.push(eq(historicoDecisoes.referencia, referencia));
  }

  return await db.select().from(historicoDecisoes)
    .where(and(...condicoes))
    .orderBy(desc(historicoDecisoes.createdAt))
    .limit(500);
}

/**
 * Buscar padrões de alocação aprendidos pela IA.
 */
export async function buscarPadroesAlocacao(userId: number, referencia?: string) {
  const db = await getDb();
  if (!db) return [];

  const condicoes = [eq(padroesAlocacao.userId, userId)];
  if (referencia) {
    condicoes.push(eq(padroesAlocacao.referencia, referencia));
  }

  return await db.select().from(padroesAlocacao)
    .where(and(...condicoes))
    .orderBy(desc(padroesAlocacao.scoreTotal));
}

/**
 * Atualizar ou criar padrão de alocação.
 * Chamada após cada decisão para atualizar os scores.
 */
export async function atualizarPadraoAlocacao(userId: number, data: {
  referencia: string;
  maquinaId: number;
  tearNome: string;
  larguraPreferida?: string;
  corBorrachaPreferida?: string;
  sucesso?: boolean;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Buscar padrão existente
  const existente = await db.select().from(padroesAlocacao)
    .where(and(
      eq(padroesAlocacao.userId, userId),
      eq(padroesAlocacao.referencia, data.referencia),
      eq(padroesAlocacao.maquinaId, data.maquinaId)
    ))
    .limit(1);

  if (existente.length > 0) {
    // Atualizar padrão existente
    const atual = existente[0];
    const novoTotal = atual.totalAlocacoes + 1;
    const novoScoreFrequencia = Math.min(100, novoTotal * 5); // +5 por alocação, max 100
    const novoScoreSucesso = data.sucesso !== false
      ? Math.min(100, atual.scoreSucesso + 2)
      : Math.max(0, atual.scoreSucesso - 5);
    const novoScoreTotal = Math.round((novoScoreFrequencia + novoScoreSucesso + atual.scoreAgrupamento) / 3);

    await db.update(padroesAlocacao).set({
      scoreFrequencia: novoScoreFrequencia,
      scoreSucesso: novoScoreSucesso,
      scoreTotal: novoScoreTotal,
      totalAlocacoes: novoTotal,
      ultimaAlocacao: new Date(),
      larguraPreferida: data.larguraPreferida || atual.larguraPreferida,
      corBorrachaPreferida: data.corBorrachaPreferida || atual.corBorrachaPreferida,
    }).where(eq(padroesAlocacao.id, atual.id));
  } else {
    // Criar novo padrão
    await db.insert(padroesAlocacao).values({
      userId,
      referencia: data.referencia,
      maquinaId: data.maquinaId,
      tearNome: data.tearNome,
      scoreFrequencia: 5,
      scoreSucesso: 50,
      scoreAgrupamento: 50,
      scoreTotal: 35,
      totalAlocacoes: 1,
      ultimaAlocacao: new Date(),
      larguraPreferida: data.larguraPreferida,
      corBorrachaPreferida: data.corBorrachaPreferida,
    });
  }
}

/**
 * Atualizar regras de compatibilidade entre referências.
 * Chamada quando duas referências são programadas na mesma máquina.
 */
export async function atualizarRegraCompatibilidade(userId: number, data: {
  referencia1: string;
  referencia2: string;
  maquinaId: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Normalizar ordem das referências para evitar duplicatas
  const [ref1, ref2] = [data.referencia1, data.referencia2].sort();

  const existente = await db.select().from(regrasCompatibilidade)
    .where(and(
      eq(regrasCompatibilidade.userId, userId),
      eq(regrasCompatibilidade.referencia1, ref1),
      eq(regrasCompatibilidade.referencia2, ref2)
    ))
    .limit(1);

  if (existente.length > 0) {
    const atual = existente[0];
    const novasVezes = atual.vezesJuntas + 1;
    const novoScore = Math.min(100, 50 + novasVezes * 5);

    await db.update(regrasCompatibilidade).set({
      vezesJuntas: novasVezes,
      scoreCompatibilidade: novoScore,
      maquinaIdPreferida: data.maquinaId,
    }).where(eq(regrasCompatibilidade.id, atual.id));
  } else {
    await db.insert(regrasCompatibilidade).values({
      userId,
      referencia1: ref1,
      referencia2: ref2,
      vezesJuntas: 1,
      scoreCompatibilidade: 55,
      maquinaIdPreferida: data.maquinaId,
    });
  }
}

/**
 * Recalcular scores de agrupamento para padrões de alocação.
 * Baseado nas regras de compatibilidade aprendidas.
 */
export async function recalcularScoresAgrupamento(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  // Buscar todos os padrões do usuário
  const padroes = await db.select().from(padroesAlocacao)
    .where(eq(padroesAlocacao.userId, userId));

  // Buscar todas as regras de compatibilidade
  const regras = await db.select().from(regrasCompatibilidade)
    .where(eq(regrasCompatibilidade.userId, userId));

  // Para cada padrão, calcular score de agrupamento
  for (const padrao of padroes) {
    let scoreAgrupamento = 50; // Base

    // Buscar regras que envolvem esta referência nesta máquina
    const regrasRelevantes = regras.filter(
      r => (r.referencia1 === padrao.referencia || r.referencia2 === padrao.referencia) &&
        r.maquinaIdPreferida === padrao.maquinaId
    );

    if (regrasRelevantes.length > 0) {
      const mediaCompatibilidade = regrasRelevantes.reduce(
        (sum, r) => sum + r.scoreCompatibilidade, 0
      ) / regrasRelevantes.length;
      scoreAgrupamento = Math.round(mediaCompatibilidade);
    }

    const novoScoreTotal = Math.round(
      (padrao.scoreFrequencia + padrao.scoreSucesso + scoreAgrupamento) / 3
    );

    await db.update(padroesAlocacao).set({
      scoreAgrupamento,
      scoreTotal: novoScoreTotal,
    }).where(eq(padroesAlocacao.id, padrao.id));
  }
}

/**
 * Obter estatísticas da IA para exibir no dashboard.
 */
export async function obterEstatisticasIA(userId: number) {
  const db = await getDb();
  if (!db) return { totalDecisoes: 0, totalPadroes: 0, aceitacaoIA: 0 };

  const decisoes = await db.select().from(historicoDecisoes)
    .where(eq(historicoDecisoes.userId, userId));

  const padroes = await db.select().from(padroesAlocacao)
    .where(eq(padroesAlocacao.userId, userId));

  const totalDecisoes = decisoes.length;
  const sugestoesAceitas = decisoes.filter(d => d.usuarioAceitouSugestao).length;
  const sugestoesFeitas = decisoes.filter(d => d.foiSugestaoIA).length;
  const aceitacaoIA = sugestoesFeitas > 0 ? Math.round((sugestoesAceitas / sugestoesFeitas) * 100) : 0;

  return {
    totalDecisoes,
    totalPadroes: padroes.length,
    aceitacaoIA,
    topPadroes: padroes.sort((a, b) => b.scoreTotal - a.scoreTotal).slice(0, 10),
  };
}

// ==================== PARADAS / OEE ====================

export async function listarParadas(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(paradasMaquina).where(eq(paradasMaquina.userId, userId)).orderBy(desc(paradasMaquina.createdAt));
}

export async function registrarParada(parada: InsertParadaMaquina) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(paradasMaquina).values({
    ...parada,
    inicio: parada.inicio || new Date()
  }).returning();
  return result[0];
}

/** Com userId, só finaliza a parada se ela for desse usuário. */
export async function finalizarParada(id: number, atualizacao: Partial<InsertParadaMaquina>, userId?: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.update(paradasMaquina)
    .set({ ...atualizacao, updatedAt: new Date() })
    .where(userId === undefined
      ? eq(paradasMaquina.id, id)
      : and(eq(paradasMaquina.id, id), eq(paradasMaquina.userId, userId)))
    .returning();
  return result[0];
}

// ============================================================
// PERFIL DA EMPRESA
// ============================================================

export async function getPerfilEmpresa(userId: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(perfilEmpresa).where(eq(perfilEmpresa.userId, userId));
  return result[0] || null;
}

export async function upsertPerfilEmpresa(data: InsertPerfilEmpresa) {
  const db = await getDb();
  if (!db) return null;

  const existente = await getPerfilEmpresa(data.userId);

  if (existente) {
    const result = await db.update(perfilEmpresa)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(perfilEmpresa.userId, data.userId))
      .returning();
    return result[0];
  } else {
    const result = await db.insert(perfilEmpresa).values({ ...data, createdAt: new Date(), updatedAt: new Date() }).returning();
    return result[0];
  }
}

// ============================================================
// OPERADORES E REGISTROS DE MONTAGEM
// ============================================================

export async function listarOperadores(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(operadoresMontagem).where(and(eq(operadoresMontagem.userId, userId), eq(operadoresMontagem.ativo, true))).orderBy(operadoresMontagem.nome);
}

export async function criarOperador(data: InsertOperadorMontagem) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(operadoresMontagem).values(data).returning();
  return result[0];
}

export async function atualizarOperador(id: number, userId: number, data: Partial<InsertOperadorMontagem>) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.update(operadoresMontagem)
    .set({ ...data, updatedAt: new Date() })
    .where(and(eq(operadoresMontagem.id, id), eq(operadoresMontagem.userId, userId)))
    .returning();
  return result[0] || null;
}

export async function excluirOperador(id: number, userId: number) {
  const db = await getDb();
  if (!db) return false;
  
  // We perform a soft delete by setting ativo to false
  await db.update(operadoresMontagem)
    .set({ ativo: false, updatedAt: new Date() })
    .where(and(eq(operadoresMontagem.id, id), eq(operadoresMontagem.userId, userId)));
  
  return true;
}

export async function getMontagensEmAndamento(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select()
    .from(registrosMontagem)
    .where(and(eq(registrosMontagem.userId, userId), inArray(registrosMontagem.status, ["EM_ANDAMENTO", "PAUSADO"])));
}

export async function getTodasMontagensRegistradas(userId: number) {
  const db = await getDb();
  if (!db) return [];
  const result = await db.select({
    registro: registrosMontagem,
    operadorNome: operadoresMontagem.nome,
    maquinaNome: maquinas.nome
  })
  .from(registrosMontagem)
  .innerJoin(operadoresMontagem, eq(registrosMontagem.operadorId, operadoresMontagem.id))
  .innerJoin(maquinas, eq(registrosMontagem.maquinaId, maquinas.id))
  .where(eq(registrosMontagem.userId, userId))
  .orderBy(desc(registrosMontagem.createdAt));
  
  return result.map(r => ({
    ...r.registro,
    operadorNome: r.operadorNome,
    maquinaNome: r.maquinaNome
  }));
}

export async function getRegistroMontagemById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(registrosMontagem).where(eq(registrosMontagem.id, id)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function startMontagem(data: InsertRegistroMontagem) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(registrosMontagem).values({
    ...data,
    status: "EM_ANDAMENTO",
    ultimoInicio: new Date()
  }).returning();
  return result[0];
}

export async function pauzMontagem(id: number) {
  const db = await getDb();
  if (!db) return null;
  const [registro] = await db.select().from(registrosMontagem).where(eq(registrosMontagem.id, id));
  if (!registro || !registro.ultimoInicio || registro.status !== "EM_ANDAMENTO") return await getTodasMontagensRegistradas(registro ? registro.userId : 0).then(r => r.find(x => x.id === id)) || null;
  
  const duracao = Math.floor((new Date().getTime() - new Date(registro.ultimoInicio).getTime()) / 1000);
  await db.update(registrosMontagem).set({
    status: "PAUSADO",
    tempoDecorridoSegundos: (registro.tempoDecorridoSegundos || 0) + duracao,
    ultimoInicio: null,
    updatedAt: new Date()
  }).where(eq(registrosMontagem.id, id));
  
  const all = await getTodasMontagensRegistradas(registro.userId);
  return all.find(x => x.id === id) || null;
}

export async function resumeMontagem(id: number) {
  const db = await getDb();
  if (!db) return null;
  const [registro] = await db.select().from(registrosMontagem).where(eq(registrosMontagem.id, id));
  if (!registro) return null;
  await db.update(registrosMontagem).set({
    status: "EM_ANDAMENTO",
    ultimoInicio: new Date(),
    updatedAt: new Date()
  }).where(eq(registrosMontagem.id, id));
  
  const all = await getTodasMontagensRegistradas(registro.userId);
  return all.find(x => x.id === id) || null;
}

export async function concluirMontagem(id: number) {
  const db = await getDb();
  if (!db) return null;
  const [registro] = await db.select().from(registrosMontagem).where(eq(registrosMontagem.id, id));
  if (!registro) return null;
  let duracaoExtra = 0;
  if (registro.status === "EM_ANDAMENTO" && registro.ultimoInicio) {
    duracaoExtra = Math.floor((new Date().getTime() - new Date(registro.ultimoInicio).getTime()) / 1000);
  }
  await db.update(registrosMontagem).set({
    status: "CONCLUIDO",
    tempoDecorridoSegundos: (registro.tempoDecorridoSegundos || 0) + duracaoExtra,
    ultimoInicio: null,
    dataConclusao: new Date(),
    updatedAt: new Date()
  }).where(eq(registrosMontagem.id, id));
  
  // Atualiza as ordens na Planilha de Montagens dessa máquina para concluir, ativando as letras verdes
  await db.update(montagens).set({
    status: "CONCLUÍDO",
    updatedAt: new Date()
  }).where(and(
    eq(montagens.maquinaId, registro.maquinaId),
    inArray(montagens.status, ["AGUARDANDO", "EM PRODUÇÃO", "PAUSADO", "EM MONTAGEM"])
  ));
  
  const all = await getTodasMontagensRegistradas(registro.userId);
  return all.find(x => x.id === id) || null;
}

export async function removerRegistroMontagem(id: number) {
  const db = await getDb();
  if (!db) return false;
  await db.delete(registrosMontagem).where(eq(registrosMontagem.id, id));
  return true;
}

// ============================================================
// HISTÓRICO DE PROGRAMAÇÕES (tela Nova Ordem)
// ============================================================
export async function criarProgramacao(data: InsertProgramacao) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(programacoes).values(data).returning({ id: programacoes.id });
  return result[0];
}

export async function listarProgramacoes(userId: number, limite = 50) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(programacoes)
    .where(eq(programacoes.userId, userId))
    .orderBy(desc(programacoes.createdAt))
    .limit(limite);
}

/** Busca ordens por id, incluindo as removidas (para saber o que mudou depois). */
export async function getOrdensPorIdsComRemovidas(userId: number, ids: number[]) {
  const db = await getDb();
  if (!db || ids.length === 0) return [];
  return await db.select().from(ordensProducao).where(
    and(eq(ordensProducao.userId, userId), inArray(ordensProducao.id, ids))
  );
}

/** Todas as máquinas do usuário, inclusive removidas (só para mostrar o nome no histórico). */
export async function getMaquinasComRemovidas(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(maquinas).where(eq(maquinas.userId, userId));
}