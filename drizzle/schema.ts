import { integer as int, pgTable, text, timestamp, varchar, boolean, serial } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  passwordHash: varchar("passwordHash", { length: 255 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: varchar("role", { length: 20 }).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const maquinas = pgTable("maquinas", {
  id: serial("id").primaryKey(),
  userId: int("userId").notNull(),
  nome: varchar("nome", { length: 255 }).notNull(),
  descricao: text("descricao"),
  tipo: varchar("tipo", { length: 50 }).default("TEAR"),
  bocas: int("bocas").default(8),
  larguraMaxima: int("larguraMaxima").default(55),
  alimentador: varchar("alimentador", { length: 10 }).default("COM"),
  velocidadeMedia: int("velocidadeMedia").default(25),
  produtosCompativeis: text("produtosCompativeis"),
  ativa: boolean("ativa").default(true).notNull(),
  deletedAt: timestamp("deletedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Maquina = typeof maquinas.$inferSelect;
export type InsertMaquina = typeof maquinas.$inferInsert;

export const ordensProducao = pgTable("ordensProducao", {
  id: serial("id").primaryKey(),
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
  status: varchar("status", { length: 50 }).default("AGUARDANDO").notNull(),
  tipoProducao: varchar("tipoProducao", { length: 50 }).default("REPOSICAO").notNull(),
  sequencia: int("sequencia").default(0),
  observacoes: text("observacoes"),
  instrucoesProgramacao: text("instrucoesProgramacao"),
  deletedAt: timestamp("deletedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type OrdemProducao = typeof ordensProducao.$inferSelect;
export type InsertOrdemProducao = typeof ordensProducao.$inferInsert;

export const produtos = pgTable("produtos", {
  id: serial("id").primaryKey(),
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
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Produto = typeof produtos.$inferSelect;
export type InsertProduto = typeof produtos.$inferInsert;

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

export const montagens = pgTable("montagens", {
  id: serial("id").primaryKey(),
  userId: int("userId").notNull(),
  maquinaId: int("maquinaId").notNull(),
  op: varchar("op", { length: 255 }).notNull(),
  boca: int("boca"),
  cliente: varchar("cliente", { length: 255 }),
  referencia: varchar("referencia", { length: 255 }),
  largura: varchar("largura", { length: 50 }),
  cor: varchar("cor", { length: 100 }),
  metros: varchar("metros", { length: 50 }),
  entrada: timestamp("entrada"),
  saida: timestamp("saida"),
  entrega: timestamp("entrega"),
  status: varchar("status", { length: 50 }).default("AGUARDANDO").notNull(),
  prioridade: varchar("prioridade", { length: 10 }).default("4°").notNull(),
  anotacoes: text("anotacoes"),
  ativo: boolean("ativo").default(true).notNull(),
  deletedAt: timestamp("deletedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Montagem = typeof montagens.$inferSelect;
export type InsertMontagem = typeof montagens.$inferInsert;

export const montagesRelacoes = relations(montagens, ({ one }) => ({
  usuario: one(users, { fields: [montagens.userId], references: [users.id] }),
  maquina: one(maquinas, { fields: [montagens.maquinaId], references: [maquinas.id] }),
}));

export const prioridades = pgTable("prioridades", {
  id: serial("id").primaryKey(),
  userId: int("userId").notNull(),
  tearId: int("tearId").notNull(),
  /** OP escolhida como prioridade desta máquina (os dados dela vêm da programação) */
  op: varchar("op", { length: 255 }),
  referencia: varchar("referencia", { length: 255 }),
  cliente: varchar("cliente", { length: 255 }),
  cor: varchar("cor", { length: 100 }),
  observacoes: text("observacoes"),
  ordem: int("ordem").default(1).notNull(),
  status: varchar("status", { length: 50 }).default("prioridade").notNull(),
  data: timestamp("data").notNull(),
  deletedAt: timestamp("deletedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Prioridade = typeof prioridades.$inferSelect;
export type InsertPrioridade = typeof prioridades.$inferInsert;

export const prioridadesRelacoes = relations(prioridades, ({ one }) => ({
  usuario: one(users, { fields: [prioridades.userId], references: [users.id] }),
}));

export const planilhasWord = pgTable("planilhasWord", {
  id: serial("id").primaryKey(),
  userId: int("userId").notNull(),
  tipo: varchar("tipo", { length: 50 }).notNull(),
  nomeArquivo: varchar("nomeArquivo", { length: 255 }).notNull(),
  urlArquivo: text("urlArquivo").notNull(),
  dataGeracao: timestamp("dataGeracao").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PlanilhaWord = typeof planilhasWord.$inferSelect;
export type InsertPlanilhaWord = typeof planilhasWord.$inferInsert;

export const historicoDecisoes = pgTable("historicoDecisoes", {
  id: serial("id").primaryKey(),
  userId: int("userId").notNull(),
  maquinaId: int("maquinaId").notNull(),
  tearNome: varchar("tearNome", { length: 50 }).notNull(),
  bocaAtribuida: int("bocaAtribuida").notNull(),
  totalBocasMaquina: int("totalBocasMaquina").notNull(),
  referencia: varchar("referencia", { length: 255 }).notNull(),
  largura: varchar("largura", { length: 100 }),
  cor: varchar("cor", { length: 100 }),
  corBorracha: varchar("corBorracha", { length: 100 }),
  metros: int("metros").default(0),
  cliente: varchar("cliente", { length: 255 }),
  tipoProducao: varchar("tipoDecisao", { length: 50 }).default("REPOSICAO").notNull(),
  foiSugestaoIA: boolean("foiSugestaoIA").default(false).notNull(),
  usuarioAceitouSugestao: boolean("usuarioAceitouSugestao").default(false),
  tearSugeridoPelaIA: varchar("tearSugeridoPelaIA", { length: 50 }),
  bocaSugeridaPelaIA: int("bocaSugeridaPelaIA"),
  foiEdicaoManual: boolean("foiEdicaoManual").default(false),
  tipoEdicao: varchar("tipoEdicao", { length: 50 }),
  producaoConcluida: boolean("producaoConcluida").default(false),
  tempoRealMinutos: int("tempoRealMinutos"),
  tempoEstimadoMinutos: int("tempoEstimadoMinutos"),
  referenciasVizinhas: text("referenciasVizinhas"),
  larguraVizinhas: text("larguraVizinhas"),
  coresVizinhas: text("coresVizinhas"),
  corBorrachaVizinhas: text("corBorrachaVizinhas"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type HistoricoDecisao = typeof historicoDecisoes.$inferSelect;
export type InsertHistoricoDecisao = typeof historicoDecisoes.$inferInsert;

export const padroesAlocacao = pgTable("padroesAlocacao", {
  id: serial("id").primaryKey(),
  userId: int("userId").notNull(),
  referencia: varchar("referencia", { length: 255 }).notNull(),
  maquinaId: int("maquinaId").notNull(),
  tearNome: varchar("tearNome", { length: 50 }).notNull(),
  scoreFrequencia: int("scoreFrequencia").default(0).notNull(),
  scoreSucesso: int("scoreSucesso").default(0).notNull(),
  scoreAgrupamento: int("scoreAgrupamento").default(0).notNull(),
  scoreTotal: int("scoreTotal").default(0).notNull(),
  larguraPreferida: varchar("larguraPreferida", { length: 100 }),
  corBorrachaPreferida: varchar("corBorrachaPreferida", { length: 100 }),
  totalAlocacoes: int("totalAlocacoes").default(0).notNull(),
  ultimaAlocacao: timestamp("ultimaAlocacao"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type PadraoAlocacao = typeof padroesAlocacao.$inferSelect;
export type InsertPadraoAlocacao = typeof padroesAlocacao.$inferInsert;

export const regrasCompatibilidade = pgTable("regrasCompatibilidade", {
  id: serial("id").primaryKey(),
  userId: int("userId").notNull(),
  referencia1: varchar("referencia1", { length: 255 }).notNull(),
  referencia2: varchar("referencia2", { length: 255 }).notNull(),
  vezesJuntas: int("vezesJuntas").default(0).notNull(),
  scoreCompatibilidade: int("scoreCompatibilidade").default(50).notNull(),
  maquinaIdPreferida: int("maquinaIdPreferida"),
  larguraCompativel: boolean("larguraCompativel").default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type RegraCompatibilidade = typeof regrasCompatibilidade.$inferSelect;
export type InsertRegraCompatibilidade = typeof regrasCompatibilidade.$inferInsert;

export const historicoDecisoesRelacoes = relations(historicoDecisoes, ({ one }) => ({
  usuario: one(users, { fields: [historicoDecisoes.userId], references: [users.id] }),
  maquina: one(maquinas, { fields: [historicoDecisoes.maquinaId], references: [maquinas.id] }),
}));

export const padroesAlocacaoRelacoes = relations(padroesAlocacao, ({ one }) => ({
  usuario: one(users, { fields: [padroesAlocacao.userId], references: [users.id] }),
  maquina: one(maquinas, { fields: [padroesAlocacao.maquinaId], references: [maquinas.id] }),
}));

export const paradasMaquina = pgTable("paradasMaquina", {
  id: serial("id").primaryKey(),
  userId: int("userId").notNull(),
  maquinaId: int("maquinaId").notNull(),
  motivo: varchar("motivo", { length: 255 }).notNull(),
  inicio: timestamp("inicio").defaultNow().notNull(),
  fim: timestamp("fim"),
  observacoes: text("observacoes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type ParadaMaquina = typeof paradasMaquina.$inferSelect;
export type InsertParadaMaquina = typeof paradasMaquina.$inferInsert;

export const paradasMaquinaRelacoes = relations(paradasMaquina, ({ one }) => ({
  maquina: one(maquinas, { fields: [paradasMaquina.maquinaId], references: [maquinas.id] }),
  usuario: one(users, { fields: [paradasMaquina.userId], references: [users.id] }),
}));

export const perfilEmpresa = pgTable("perfilEmpresa", {
  id: serial("id").primaryKey(),
  userId: int("userId").notNull().unique(), // One profile per user
  nomeEmpresa: varchar("nomeEmpresa", { length: 255 }),
  descricao: text("descricao"),
  fotoPerfil: text("fotoPerfil"),
  capaFundo: text("capaFundo"),
  metaProdutividadeDiaria: int("metaProdutividadeDiaria").default(100),
  horarioFuncionamento: varchar("horarioFuncionamento", { length: 255 }),
  setorAtuacao: varchar("setorAtuacao", { length: 255 }),
  telefone: varchar("telefone", { length: 50 }),
  emailContato: varchar("emailContato", { length: 320 }),
  endereco: text("endereco"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type PerfilEmpresa = typeof perfilEmpresa.$inferSelect;
export type InsertPerfilEmpresa = typeof perfilEmpresa.$inferInsert;

export const perfilEmpresaRelacoes = relations(perfilEmpresa, ({ one }) => ({
  usuario: one(users, { fields: [perfilEmpresa.userId], references: [users.id] }),
}));

export const operadoresMontagem = pgTable("operadoresMontagem", {
  id: serial("id").primaryKey(),
  userId: int("userId").notNull(),
  nome: varchar("nome", { length: 255 }).notNull(),
  ativo: boolean("ativo").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type OperadorMontagem = typeof operadoresMontagem.$inferSelect;
export type InsertOperadorMontagem = typeof operadoresMontagem.$inferInsert;

export const operadoresMontagemRelacoes = relations(operadoresMontagem, ({ one }) => ({
  usuario: one(users, { fields: [operadoresMontagem.userId], references: [users.id] }),
}));

export const registrosMontagem = pgTable("registrosMontagem", {
  id: serial("id").primaryKey(),
  userId: int("userId").notNull(),
  maquinaId: int("maquinaId").notNull(),
  operadorId: int("operadorId").notNull(),
  status: varchar("status", { length: 50 }).default("EM_ANDAMENTO").notNull(), // EM_ANDAMENTO, PAUSADO, CONCLUIDO
  tempoDecorridoSegundos: int("tempoDecorridoSegundos").default(0).notNull(),
  ultimoInicio: timestamp("ultimoInicio"),
  dataConclusao: timestamp("dataConclusao"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type RegistroMontagem = typeof registrosMontagem.$inferSelect;
export type InsertRegistroMontagem = typeof registrosMontagem.$inferInsert;

export const registrosMontagemRelacoes = relations(registrosMontagem, ({ one }) => ({
  usuario: one(users, { fields: [registrosMontagem.userId], references: [users.id] }),
  maquina: one(maquinas, { fields: [registrosMontagem.maquinaId], references: [maquinas.id] }),
  operador: one(operadoresMontagem, { fields: [registrosMontagem.operadorId], references: [operadoresMontagem.id] }),
}));

// Histórico das programações criadas na tela Nova Ordem.
// Guarda o que foi preenchido, o que a IA sugeriu, o que foi lançado e as
// ordens geradas (para depois comparar e mostrar o que mudou).
export const programacoes = pgTable("programacoes", {
  id: serial("id").primaryKey(),
  userId: int("userId").notNull(),
  op: varchar("op", { length: 255 }).notNull(),
  cliente: varchar("cliente", { length: 255 }),
  referencia: varchar("referencia", { length: 255 }),
  largura: varchar("largura", { length: 100 }),
  cor: varchar("cor", { length: 100 }),
  corBorracha: varchar("corBorracha", { length: 100 }),
  metros: int("metros").default(0),
  tipoProducao: varchar("tipoProducao", { length: 50 }).default("REPOSICAO").notNull(),
  dataEntrada: timestamp("dataEntrada"),
  dataEntrega: timestamp("dataEntrega"),
  dataSaida: timestamp("dataSaida"),
  instrucoes: text("instrucoes"),
  maquinaId: int("maquinaId").notNull(),
  tearNome: varchar("tearNome", { length: 255 }),
  tearSugerido: varchar("tearSugerido", { length: 255 }),
  aceitouSugestao: boolean("aceitouSugestao").default(true).notNull(),
  bocas: text("bocas"), // JSON: number[]
  motivo: text("motivo"),
  motivosDetalhados: text("motivosDetalhados"), // JSON: string[]
  resumo: text("resumo"),
  ordemIds: text("ordemIds"), // JSON: number[]
  ordensCriadas: text("ordensCriadas"), // JSON: retrato das ordens no momento do lançamento
  // Para o aprendizado: o que a IA sugeriu e a velocidade usada na conta de horas
  bocasSugeridas: int("bocasSugeridas"),
  metrosPorHora: int("metrosPorHora"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Programacao = typeof programacoes.$inferSelect;
export type InsertProgramacao = typeof programacoes.$inferInsert;