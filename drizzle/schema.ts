import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal, boolean, date } from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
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

// Tabela de máquinas/teares
export const maquinas = mysqlTable("maquinas", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  nome: varchar("nome", { length: 255 }).notNull(),
  descricao: text("descricao"),
  ativa: boolean("ativa").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Maquina = typeof maquinas.$inferSelect;
export type InsertMaquina = typeof maquinas.$inferInsert;

// Tabela de ordens de produção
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
  dataEntrada: timestamp("dataEntrada"),
  dataSaida: timestamp("dataSaida"),
  dataEntrega: timestamp("dataEntrega"),
  status: mysqlEnum("status", ["EM PRODUÇÃO", "AGUARDANDO", "CONCLUÍDO", "CANCELADA"]).default("AGUARDANDO").notNull(),
  tipoProducao: mysqlEnum("tipoProducao", ["REPOSICAO", "MONTAGEM"]).default("REPOSICAO").notNull(),
  sequencia: int("sequencia").default(0),
  observacoes: text("observacoes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type OrdemProducao = typeof ordensProducao.$inferSelect;
export type InsertOrdemProducao = typeof ordensProducao.$inferInsert;

// Tabela de produtos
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

// Tabela de montagens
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

// Tabela de prioridades do dia
export const prioridades = mysqlTable("prioridades", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  tearId: int("tearId").notNull(),
  referencia: varchar("referencia", { length: 255 }),
  cliente: varchar("cliente", { length: 255 }),
  cor: varchar("cor", { length: 100 }),
  ordem: int("ordem").default(1).notNull(),
  status: mysqlEnum("status", ["urgente", "alta", "media", "normal"]).default("normal").notNull(),
  data: date("data").notNull(),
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
