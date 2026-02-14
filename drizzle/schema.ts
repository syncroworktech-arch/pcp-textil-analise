import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal, boolean, date, json, float } from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

/**
 * Core user table backing auth flow.
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Tabela de máquinas/teares - com soft delete e campos expandidos
export const maquinas = mysqlTable("maquinas", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  nome: varchar("nome", { length: 255 }).notNull(),
  descricao: text("descricao"),
  tipo: varchar("tipo", { length: 50 }).default("TEAR"), // TEAR, RAMA, URDIDEIRA, REVISADEIRA, CIRCULAR, TRANÇADEIRA, OUTROS
  bocas: int("bocas").default(8),
  larguraMaxima: int("larguraMaxima").default(55),
  alimentador: varchar("alimentador", { length: 10 }).default("COM"), // COM, SEM
  velocidadeMedia: int("velocidadeMedia").default(25),
  produtosCompativeis: text("produtosCompativeis"), // JSON array: ["EL389", "EL016"]
  ativa: boolean("ativa").default(true).notNull(),
  deletedAt: timestamp("deletedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Maquina = typeof maquinas.$inferSelect;
export type InsertMaquina = typeof maquinas.$inferInsert;

// Tabela de ordens de produção - com soft delete
export const ordensProducao = mysqlTable("ordensProducao", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  maquinaId: int("maquinaId").notNull(),
  op: varchar("op", { length: 255 }).notNull(),
  boca: int("boca"),
  bocasUtilizadas: int("bocasUtilizadas").default(1),
  cliente: varchar("cliente", { length: 255 }),
  referencia: varchar("referencia", { length: 255 }),
  largura: varchar("largura", { length: 100 }),
  cor: varchar("cor", { length: 100 }),
  corBorracha: varchar("corBorracha", { length: 100 }),
  metros: int("metros").default(0),
  metrosPorHora: int("metrosPorHora").default(16),
  dataEntrada: date("dataEntrada"),
  dataSaida: date("dataSaida"),
  dataEntrega: date("dataEntrega"),
  status: mysqlEnum("status", ["EM PRODUÇÃO", "AGUARDANDO", "CONCLUÍDO", "CANCELADA"]).default("AGUARDANDO").notNull(),
  tipoProducao: mysqlEnum("tipoProducao", ["REPOSICAO", "MONTAGEM"]).default("REPOSICAO").notNull(),
  sequencia: int("sequencia").default(0),
  observacoes: text("observacoes"),
  instrucoesProgramacao: text("instrucoesProgramacao"), // Instruções para IA controlar bocas
  deletedAt: timestamp("deletedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type OrdemProducao = typeof ordensProducao.$inferSelect;
export type InsertOrdemProducao = typeof ordensProducao.$inferInsert;

// Tabela de produtos - com soft delete
export const produtos = mysqlTable("produtos", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  referencia: varchar("referencia", { length: 255 }).notNull(),
  nome: varchar("nome", { length: 255 }).notNull(),
  metrosPorHora: varchar("metrosPorHora", { length: 50 }).notNull(),
  largura: varchar("largura", { length: 100 }),
  cor: varchar("cor", { length: 100 }),
  corBorracha: varchar("corBorracha", { length: 100 }),
  descricao: text("descricao"),
  ativo: boolean("ativo").default(true).notNull(),
  deletedAt: timestamp("deletedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Produto = typeof produtos.$inferSelect;
export type InsertProduto = typeof produtos.$inferInsert;

// Relações
export const usuariosRelacoes = relations(users, ({ many }) => ({
  maquinas: many(maquinas),
  ordensProducao: many(ordensProducao),
}));

export const maquinasRelacoes = relations(maquinas, ({ one, many }) => ({
  usuario: one(users, { fields: [maquinas.userId], references: [users.id] }),
  ordensProducao: many(ordensProducao),
}));

export const ordensProducaoRelacoes = relations(ordensProducao, ({ one }) => ({
  usuario: one(users, { fields: [ordensProducao.userId], references: [users.id] }),
  maquina: one(maquinas, { fields: [ordensProducao.maquinaId], references: [maquinas.id] }),
}));

// Tabela de montagens - com soft delete
export const montagens = mysqlTable("montagens", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  maquinaId: int("maquinaId").notNull(),
  op: varchar("op", { length: 255 }).notNull(),
  boca: int("boca"),
  cliente: varchar("cliente", { length: 255 }),
  referencia: varchar("referencia", { length: 255 }),
  largura: varchar("largura", { length: 50 }),
  cor: varchar("cor", { length: 100 }),
  metros: varchar("metros", { length: 50 }),
  entrada: date("entrada"),
  saida: date("saida"),
  entrega: date("entrega"),
  status: varchar("status", { length: 50 }).default("AGUARDANDO").notNull(),
  prioridade: varchar("prioridade", { length: 10 }).default("4°").notNull(),
  anotacoes: text("anotacoes"),
  ativo: boolean("ativo").default(true).notNull(),
  deletedAt: timestamp("deletedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Montagem = typeof montagens.$inferSelect;
export type InsertMontagem = typeof montagens.$inferInsert;

// Relações atualizadas
export const montagesRelacoes = relations(montagens, ({ one }) => ({
  usuario: one(users, { fields: [montagens.userId], references: [users.id] }),
  maquina: one(maquinas, { fields: [montagens.maquinaId], references: [maquinas.id] }),
}));

// Tabela de prioridades do dia - com soft delete
export const prioridades = mysqlTable("prioridades", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  tearId: int("tearId").notNull(),
  referencia: varchar("referencia", { length: 255 }),
  cliente: varchar("cliente", { length: 255 }),
  cor: varchar("cor", { length: 100 }),
  observacoes: text("observacoes"),
  ordem: int("ordem").default(1).notNull(),
  status: mysqlEnum("status", ["urgente", "alta", "media", "normal"]).default("normal").notNull(),
  data: date("data").notNull(),
  deletedAt: timestamp("deletedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Prioridade = typeof prioridades.$inferSelect;
export type InsertPrioridade = typeof prioridades.$inferInsert;

// Relações de prioridades
export const prioridadesRelacoes = relations(prioridades, ({ one }) => ({
  usuario: one(users, { fields: [prioridades.userId], references: [users.id] }),
}));


// Tabela de histórico de planilhas em Word
export const planilhasWord = mysqlTable("planilhasWord", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  tipo: mysqlEnum("tipo", ["montagens", "relatorio", "prioridades"]).notNull(),
  nomeArquivo: varchar("nomeArquivo", { length: 255 }).notNull(),
  urlArquivo: text("urlArquivo").notNull(),
  dataGeracao: timestamp("dataGeracao").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PlanilhaWord = typeof planilhasWord.$inferSelect;
export type InsertPlanilhaWord = typeof planilhasWord.$inferInsert;


// ============================================================
// TABELAS DE IA - APRENDIZADO DE MÁQUINA
// ============================================================

/**
 * Histórico de decisões de programação.
 * Cada vez que o usuário programa uma máquina, registra-se a decisão
 * para que a IA aprenda com o padrão ao longo do tempo.
 */
export const historicoDecisoes = mysqlTable("historicoDecisoes", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  
  // Dados da ordem programada
  maquinaId: int("maquinaId").notNull(),
  tearNome: varchar("tearNome", { length: 50 }).notNull(),
  bocaAtribuida: int("bocaAtribuida").notNull(),
  totalBocasMaquina: int("totalBocasMaquina").notNull(),
  
  // Características do produto
  referencia: varchar("referencia", { length: 255 }).notNull(),
  largura: varchar("largura", { length: 100 }),
  cor: varchar("cor", { length: 100 }),
  corBorracha: varchar("corBorracha", { length: 100 }),
  metros: int("metros").default(0),
  cliente: varchar("cliente", { length: 255 }),
  
  // Contexto da decisão
  tipoProducao: mysqlEnum("tipoDecisao", ["REPOSICAO", "MONTAGEM"]).default("REPOSICAO").notNull(),
  foiSugestaoIA: boolean("foiSugestaoIA").default(false).notNull(),
  usuarioAceitouSugestao: boolean("usuarioAceitouSugestao").default(false),
  tearSugeridoPelaIA: varchar("tearSugeridoPelaIA", { length: 50 }),
  bocaSugeridaPelaIA: int("bocaSugeridaPelaIA"),
  
  // Indica se foi edição manual (reposição manual, drag & drop, etc.)
  foiEdicaoManual: boolean("foiEdicaoManual").default(false),
  tipoEdicao: varchar("tipoEdicao", { length: 50 }), // "reposicao_manual", "drag_drop", "edicao_campo", "nova_ordem"
  
  // Resultado (preenchido depois)
  producaoConcluida: boolean("producaoConcluida").default(false),
  tempoRealMinutos: int("tempoRealMinutos"),
  tempoEstimadoMinutos: int("tempoEstimadoMinutos"),
  
  // Ordens vizinhas (contexto de agrupamento)
  referenciasVizinhas: text("referenciasVizinhas"), // JSON: ["EL389", "EL239"]
  larguraVizinhas: text("larguraVizinhas"), // JSON: ["30", "45"]
  coresVizinhas: text("coresVizinhas"), // JSON: ["PRETO", "BRANCO"]
  corBorrachaVizinhas: text("corBorrachaVizinhas"), // JSON: ["PRETA", "BRANCA"]
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type HistoricoDecisao = typeof historicoDecisoes.$inferSelect;
export type InsertHistoricoDecisao = typeof historicoDecisoes.$inferInsert;

/**
 * Padrões de alocação aprendidos pela IA.
 * Armazena scores de compatibilidade entre referências, máquinas e bocas
 * que são recalculados periodicamente com base no histórico.
 */
export const padroesAlocacao = mysqlTable("padroesAlocacao", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  
  // Par referência → máquina
  referencia: varchar("referencia", { length: 255 }).notNull(),
  maquinaId: int("maquinaId").notNull(),
  tearNome: varchar("tearNome", { length: 50 }).notNull(),
  
  // Scores aprendidos (0-100)
  scoreFrequencia: int("scoreFrequencia").default(0).notNull(), // Quantas vezes foi alocado aqui
  scoreSucesso: int("scoreSucesso").default(0).notNull(), // Taxa de conclusão com sucesso
  scoreAgrupamento: int("scoreAgrupamento").default(0).notNull(), // Quão bem agrupa com vizinhos
  scoreTotal: int("scoreTotal").default(0).notNull(), // Score combinado
  
  // Contexto
  larguraPreferida: varchar("larguraPreferida", { length: 100 }),
  corBorrachaPreferida: varchar("corBorrachaPreferida", { length: 100 }),
  totalAlocacoes: int("totalAlocacoes").default(0).notNull(),
  ultimaAlocacao: timestamp("ultimaAlocacao"),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PadraoAlocacao = typeof padroesAlocacao.$inferSelect;
export type InsertPadraoAlocacao = typeof padroesAlocacao.$inferInsert;

/**
 * Regras de compatibilidade aprendidas.
 * Registra quais referências funcionam bem juntas na mesma máquina.
 */
export const regrasCompatibilidade = mysqlTable("regrasCompatibilidade", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  
  // Par de referências
  referencia1: varchar("referencia1", { length: 255 }).notNull(),
  referencia2: varchar("referencia2", { length: 255 }).notNull(),
  
  // Scores de compatibilidade
  vezesJuntas: int("vezesJuntas").default(0).notNull(),
  scoreCompatibilidade: int("scoreCompatibilidade").default(50).notNull(), // 0-100
  
  // Contexto
  maquinaIdPreferida: int("maquinaIdPreferida"),
  larguraCompativel: boolean("larguraCompativel").default(true),
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RegraCompatibilidade = typeof regrasCompatibilidade.$inferSelect;
export type InsertRegraCompatibilidade = typeof regrasCompatibilidade.$inferInsert;

// Relações das tabelas de IA
export const historicoDecisoesRelacoes = relations(historicoDecisoes, ({ one }) => ({
  usuario: one(users, { fields: [historicoDecisoes.userId], references: [users.id] }),
  maquina: one(maquinas, { fields: [historicoDecisoes.maquinaId], references: [maquinas.id] }),
}));

export const padroesAlocacaoRelacoes = relations(padroesAlocacao, ({ one }) => ({
  usuario: one(users, { fields: [padroesAlocacao.userId], references: [users.id] }),
  maquina: one(maquinas, { fields: [padroesAlocacao.maquinaId], references: [maquinas.id] }),
}));
