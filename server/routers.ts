import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import {
  getOrdensPorUsuario, criarOrdem, atualizarOrdem, removerOrdem, reordenarOrdensLote,
  buscarOrdensSimilares, getMaquinasPorUsuario, criarMaquina, atualizarMaquina, removerMaquina,
  getProdutosPorUsuario, criarProduto, atualizarProduto, removerProduto,
  getMontagensPorUsuario, criarMontagem, atualizarMontagem, removerMontagem, atualizarMontagemPorOp,
  getPrioridadesPorUsuario, criarPrioridade, atualizarPrioridade, removerPrioridade,
  limparPrioridadesDoDia, getOrdensConcluidasHistorico,
  registrarDecisao, registrarEdicaoManual, buscarHistoricoDecisoes, buscarPadroesAlocacao,
  atualizarPadraoAlocacao, atualizarRegraCompatibilidade,
  recalcularScoresAgrupamento, obterEstatisticasIA,
  listarParadas, registrarParada, finalizarParada,
  getPerfilEmpresa, upsertPerfilEmpresa,
  listarOperadores, criarOperador, atualizarOperador, excluirOperador,
  getMontagensEmAndamento, getTodasMontagensRegistradas,
  startMontagem, pauzMontagem, resumeMontagem, concluirMontagem, removerRegistroMontagem,
  getOrdemById, getMaquinaById, getProdutoById, getMontagemById, getPrioridadeById, getRegistroMontagemById,
  criarProgramacao, listarProgramacoes, getOrdensPorIdsComRemovidas, getMaquinasComRemovidas
} from "./db";
import bcrypt from "bcryptjs";
import { TRPCError } from "@trpc/server";
import { parseSafeDate } from "./utils";
import { lerOrdemDeProducao, TIPOS_ACEITOS, TAMANHO_MAXIMO_BASE64 } from "./leituraOrdem";
import { lerFichaTecnica } from "./leituraFicha";
// ---- Histórico de programações (Nova Ordem) ----
type RetratoOrdem = {
  id: number; maquinaId: number; boca: number | null; op: string; cliente: string | null;
  cor: string | null; corBorracha: string | null; metros: number | null; status: string;
  dataEntrada: string | null; dataSaida: string | null; dataEntrega: string | null;
  observacoes: string | null;
};

const diaIso = (d: Date | null | undefined) => (d ? new Date(d).toISOString().slice(0, 10) : null);
const dataBr = (iso: string | null) => (iso ? iso.split("-").reverse().join("/") : "-");

function retratoDaOrdem(o: {
  id: number; maquinaId: number; boca: number | null; op: string; cliente: string | null;
  cor: string | null; corBorracha: string | null; metros: number | null; status: string;
  dataEntrada: Date | null; dataSaida: Date | null; dataEntrega: Date | null; observacoes: string | null;
}): RetratoOrdem {
  return {
    id: o.id, maquinaId: o.maquinaId, boca: o.boca, op: o.op, cliente: o.cliente,
    cor: o.cor, corBorracha: o.corBorracha, metros: o.metros, status: o.status,
    dataEntrada: diaIso(o.dataEntrada), dataSaida: diaIso(o.dataSaida), dataEntrega: diaIso(o.dataEntrega),
    observacoes: o.observacoes,
  };
}

/**
 * Guarda de propriedade (multi-tenant): garante que o registro existe E pertence ao usuário logado
 * antes de qualquer atualização/remoção por ID. Evita que um usuário altere dados de outra empresa.
 */
function assertOwnership<T extends { userId: number }>(
  record: T | null | undefined,
  userId: number,
  label: string,
): asserts record is T {
  if (!record || record.userId !== userId) {
    throw new TRPCError({ code: "FORBIDDEN", message: `${label} não encontrado(a) ou sem permissão de acesso.` });
  }
}

export async function verificarEAtualizarEstadoParadaMaquina(userId: number, maquinaId: number) {
  const todasOrdens = await getOrdensPorUsuario(userId);
  const ordensDaMaquina = todasOrdens.filter(o => o.maquinaId === maquinaId);
  const temOrdemEmProducao = ordensDaMaquina.some(o => o.status === "EM PRODUÇÃO");
  
  const paradas = await listarParadas(userId);
  const paradaAtiva = paradas.find(p => p.maquinaId === maquinaId && !p.fim);
  
  if (!temOrdemEmProducao) {
    if (!paradaAtiva) {
      await registrarParada({
        userId,
        maquinaId,
        motivo: "Aguardando OP / Setup",
        inicio: new Date()
      });
    }
  } else {
    if (paradaAtiva) {
      await finalizarParada(paradaAtiva.id, { fim: new Date(), observacoes: "Retomada automática via início de OP" });
    }
  }
}

/** Acerta as paradas automáticas de todos os teares pela produção de agora (ver paradas-sincronia.ts). */
const sincroniaEmAndamento = new Map<number, Promise<number>>();
const ultimaSincronia = new Map<number, number>();
export function sincronizarParadasComProducao(userId: number, forcar = false): Promise<number> {
  // Várias telas pedem as paradas ao mesmo tempo: uma sincronização por vez, e no máximo uma a cada 3 s
  const emAndamento = sincroniaEmAndamento.get(userId);
  if (emAndamento) return emAndamento;
  if (!forcar && Date.now() - (ultimaSincronia.get(userId) ?? 0) < 3000) return Promise.resolve(0);
  const p = executarSincroniaDeParadas(userId).finally(() => {
    sincroniaEmAndamento.delete(userId);
    ultimaSincronia.set(userId, Date.now());
  });
  sincroniaEmAndamento.set(userId, p);
  return p;
}
async function executarSincroniaDeParadas(userId: number) {
  const { decidirParadasAutomaticas, PARADA_AUTOMATICA } = await import("./paradas-sincronia");
  const [maquinasDoUsuario, todasOrdens, paradas] = await Promise.all([
    getMaquinasPorUsuario(userId), getOrdensPorUsuario(userId), listarParadas(userId),
  ]);
  const { abrir, fechar } = decidirParadasAutomaticas(maquinasDoUsuario, todasOrdens, paradas);
  for (const id of fechar) {
    await finalizarParada(id, { fim: new Date(), observacoes: "Encerrada automaticamente: o tear tem ordem em produção" }, userId);
  }
  for (const maquinaId of abrir) {
    await registrarParada({ userId, maquinaId, motivo: PARADA_AUTOMATICA, inicio: new Date() });
  }
  return abrir.length + fechar.length;
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => {
      const user = opts.ctx.user;
      if (!user) return null;
      const { passwordHash: _ph, openId: _oid, ...safeUser } = user;
      return safeUser;
    }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
    login: publicProcedure
      .input(z.object({ email: z.string().email().max(200), password: z.string().min(6).max(200) }))
      .mutation(async ({ input, ctx }) => {
        const { getDb } = await import("./db");
        const { users } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const { sdk } = await import("./_core/sdk");
        const { ONE_YEAR_MS } = await import("@shared/const");

        const dbContext = await getDb();
        if (!dbContext) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database err" });

        const [user] = await dbContext.select().from(users).where(eq(users.email, input.email));
        if (!user || !user.passwordHash) {
          throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Credenciais inválidas' });
        }

        const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
        if (!isPasswordValid) {
          throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Credenciais inválidas' });
        }

        const sessionToken = await sdk.createSessionToken(user.openId, {
          name: user.name || "",
          expiresInMs: ONE_YEAR_MS,
        });

        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });

        return { success: true };
      }),
    register: publicProcedure
      .input(z.object({ name: z.string().min(2, "Nome muito curto").max(120), email: z.string().email().max(200), password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres").max(200) }))
      .mutation(async ({ input, ctx }) => {
        // Em produção o cadastro de novas contas fica FECHADO, a não ser que a
        // variável CADASTRO_ABERTO=true esteja definida. Assim ninguém de fora
        // cria conta e usa a IA (que é paga) sem autorização.
        if (process.env.NODE_ENV === "production" && process.env.CADASTRO_ABERTO !== "true") {
          throw new TRPCError({ code: "FORBIDDEN", message: "O cadastro de novas contas está fechado. Fale com o administrador do sistema." });
        }
        const { getDb } = await import("./db");
        const { users, perfilEmpresa } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");
        const { sdk } = await import("./_core/sdk");
        const { ONE_YEAR_MS } = await import("@shared/const");
        const { randomBytes } = await import("crypto");

        const dbContext = await getDb();
        if (!dbContext) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database err" });

        const [existingUser] = await dbContext.select().from(users).where(eq(users.email, input.email));
        if (existingUser) {
          throw new TRPCError({ code: 'CONFLICT', message: 'Este e-mail já está em uso' });
        }

        const hashed = await bcrypt.hash(input.password, 10);
        const openId = randomBytes(16).toString("hex");

        const [newUser] = await dbContext.insert(users).values({
          name: input.name,
          email: input.email,
          passwordHash: hashed,
          loginMethod: "local",
          openId: openId,
        }).returning();

        // Create initial enterprise profile for this user
        await dbContext.insert(perfilEmpresa).values({
          userId: newUser.id,
          nomeEmpresa: "Minha Empresa",
        });

        const sessionToken = await sdk.createSessionToken(openId, {
          name: newUser.name || "",
          expiresInMs: ONE_YEAR_MS,
        });

        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });

        return { success: true };
      }),
    updateProfile: protectedProcedure
      .input(z.object({ name: z.string().optional(), email: z.string().email().optional() }))
      .mutation(async ({ ctx, input }) => {
        const { atualizarPerfilUsuario } = await import("./db");
        await atualizarPerfilUsuario(ctx.user.id, input);
        return { success: true };
      }),
    updatePassword: protectedProcedure
      .input(z.object({ currentPassword: z.string(), newPassword: z.string().min(6) }))
      .mutation(async ({ ctx, input }) => {
        const { getDb, atualizarSenhaUsuario } = await import("./db");
        const { users } = await import("../drizzle/schema");
        const { eq } = await import("drizzle-orm");

        const dbContext = await getDb();
        if (!dbContext) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database err" });

        const [user] = await dbContext.select().from(users).where(eq(users.id, ctx.user.id));
        if (!user || (!user.passwordHash && user.loginMethod !== "local")) {
          throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Usuário não usa autenticação local com senha.' });
        }

        if (user.passwordHash) {
          const isPasswordValid = await bcrypt.compare(input.currentPassword, user.passwordHash);
          if (!isPasswordValid) {
            throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Senha atual incorreta' });
          }
        }

        const hashed = await bcrypt.hash(input.newPassword, 10);
        await atualizarSenhaUsuario(ctx.user.id, hashed);

        return { success: true };
      }),
  }),

  empresa: router({
    getPerfil: protectedProcedure.query(async ({ ctx }) => {
      return await getPerfilEmpresa(ctx.user.id);
    }),
    atualizarPerfil: protectedProcedure
      .input(z.object({
        nomeEmpresa: z.string().optional(),
        descricao: z.string().optional(),
        fotoPerfil: z.string().optional(),
        capaFundo: z.string().optional(),
        metaProdutividadeDiaria: z.number().optional(),
        horarioFuncionamento: z.string().optional(),
        setorAtuacao: z.string().optional(),
        telefone: z.string().optional(),
        emailContato: z.string().optional(),
        endereco: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        return await upsertPerfilEmpresa({
          userId: ctx.user.id,
          ...input
        });
      }),
  }),

  ordens: router({
    listar: protectedProcedure.query(({ ctx }) =>
      getOrdensPorUsuario(ctx.user.id)
    ),
    listarConcluidasHistorico: protectedProcedure
      .input(z.object({
        inicio: z.string().optional(),
        fim: z.string().optional()
      }).optional())
      .query(({ ctx, input }) =>
        getOrdensConcluidasHistorico(ctx.user.id, input?.inicio, input?.fim)
      ),
    criar: protectedProcedure
      .input(z.object({
        maquinaId: z.number(),
        op: z.string(),
        boca: z.number().optional(),
        bocasUtilizadas: z.number().optional(),
        cliente: z.string().optional(),
        referencia: z.string().optional(),
        largura: z.string().optional(),
        cor: z.string().optional(),
        corBorracha: z.string().optional(),
        metros: z.number().optional(),
        metrosPorHora: z.number().optional(),
        dataEntrada: z.string().optional(),
        dataSaida: z.string().optional(),
        dataEntrega: z.string().optional(),
        status: z.enum(["EM PRODUÇÃO", "AGUARDANDO", "CONCLUÍDO", "CANCELADA", "FINALIZADO", "PAUSADO"]).optional(),
        tipoProducao: z.enum(["REPOSICAO", "MONTAGEM"]).optional(),
        sequencia: z.number().optional(),
        observacoes: z.string().optional(),
        instrucoesProgramacao: z.string().optional(),
        prioridade: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { prioridade, ...ordemData } = input;

        // Converter strings de data para Date de forma segura
        const novaOrdem = await criarOrdem({
          userId: ctx.user.id,
          ...ordemData,
          dataEntrada: parseSafeDate(input.dataEntrada),
          dataSaida: parseSafeDate(input.dataSaida),
          dataEntrega: parseSafeDate(input.dataEntrega),
        });

        // --- SINCRONIZAÇÃO COM MONTAGENS (Criação) ---
        if (input.tipoProducao === 'MONTAGEM') {
          await criarMontagem({
            userId: ctx.user.id,
            maquinaId: input.maquinaId,
            op: input.op,
            boca: input.boca,
            cliente: input.cliente,
            referencia: input.referencia,
            largura: input.largura,
            cor: input.cor,
            metros: input.metros?.toString(),
            entrada: parseSafeDate(input.dataEntrada),
            saida: parseSafeDate(input.dataSaida),
            entrega: parseSafeDate(input.dataEntrega),
            status: 'AGUARDANDO',
            prioridade: prioridade || '4°',
          });
        }
        // ----------------------------------------------

        await verificarEAtualizarEstadoParadaMaquina(ctx.user.id, input.maquinaId);

        return novaOrdem;
      }),
    reordenarLote: protectedProcedure
      .input(z.array(z.object({
        id: z.number(),
        sequencia: z.number(),
        maquinaId: z.number().optional()
      })))
      .mutation(({ ctx, input }) => {
        return reordenarOrdensLote(ctx.user.id, input);
      }),
    atualizar: protectedProcedure
      .input(z.object({
        id: z.number(),
        maquinaId: z.number().optional(),
        op: z.string().optional(),
        boca: z.number().optional(),
        bocasUtilizadas: z.number().optional(),
        cliente: z.string().optional(),
        referencia: z.string().optional(),
        largura: z.string().optional(),
        cor: z.string().optional(),
        corBorracha: z.string().optional(),
        metros: z.number().optional(),
        metrosPorHora: z.number().optional(),
        dataEntrada: z.string().optional(),
        dataSaida: z.string().optional(),
        dataEntrega: z.string().optional(),
        status: z.enum(["EM PRODUÇÃO", "AGUARDANDO", "CONCLUÍDO", "CANCELADA", "FINALIZADO", "PAUSADO"]).optional(),
        tipoProducao: z.enum(["REPOSICAO", "MONTAGEM"]).optional(),
        sequencia: z.number().optional(),
        observacoes: z.string().optional(),
        instrucoesProgramacao: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { id, ...data } = input;

        assertOwnership(await getOrdemById(id), ctx.user.id, "Ordem");

        const ordens = await getOrdensPorUsuario(ctx.user.id);
        const ordemAntes = ordens.find(o => o.id === id);

        // Converter strings de data para Date de forma segura
        const dataConvertida: any = { ...data };
        if (data.dataEntrada !== undefined) dataConvertida.dataEntrada = parseSafeDate(data.dataEntrada);
        if (data.dataSaida !== undefined) dataConvertida.dataSaida = parseSafeDate(data.dataSaida);
        if (data.dataEntrega !== undefined) dataConvertida.dataEntrega = parseSafeDate(data.dataEntrega);

        await atualizarOrdem(id, dataConvertida);

        let maquinaFicouVazia = false;
        let maquinaId = null;

        if (ordemAntes && ordemAntes.maquinaId) {
          await verificarEAtualizarEstadoParadaMaquina(ctx.user.id, ordemAntes.maquinaId);
          if (data.maquinaId && data.maquinaId !== ordemAntes.maquinaId) {
            maquinaFicouVazia = true;
            maquinaId = ordemAntes.maquinaId;
          }
        }
        if (data.maquinaId) {
          await verificarEAtualizarEstadoParadaMaquina(ctx.user.id, data.maquinaId);
        } else if (ordemAntes && ordemAntes.maquinaId) {
          await verificarEAtualizarEstadoParadaMaquina(ctx.user.id, ordemAntes.maquinaId);
        }

        // --- SINCRONIZAÇÃO COM MONTAGENS ---
        if (ordemAntes && ordemAntes.tipoProducao === 'MONTAGEM') {
          const syncData: any = {};
          if (data.op !== undefined) syncData.op = data.op;
          if (data.boca !== undefined) syncData.boca = data.boca;
          if (data.cliente !== undefined) syncData.cliente = data.cliente;
          if (data.referencia !== undefined) syncData.referencia = data.referencia;
          if (data.largura !== undefined) syncData.largura = data.largura;
          if (data.cor !== undefined) syncData.cor = data.cor;
          if (data.metros !== undefined) syncData.metros = String(data.metros);
          if (data.dataEntrada !== undefined) syncData.entrada = parseSafeDate(data.dataEntrada);
          if (data.dataSaida !== undefined) syncData.saida = parseSafeDate(data.dataSaida);
          if (data.dataEntrega !== undefined) syncData.entrega = parseSafeDate(data.dataEntrega);
          if (data.maquinaId !== undefined) syncData.maquinaId = data.maquinaId;
          
          if (data.status !== undefined) {
             // Mapear status da Ordem para Status da Montagem
             // Ordem: ['EM PRODUÇÃO', 'AGUARDANDO', 'CONCLUÍDO', 'CANCELADA', 'FINALIZADO', 'PAUSADO']
             // Montagem: ["AGUARDANDO", "EM MONTAGEM", "CONCLUÍDO", "CANCELADA"]
             if (data.status === 'EM PRODUÇÃO') syncData.status = 'EM MONTAGEM';
             else if (data.status === 'CONCLUÍDO' || data.status === 'FINALIZADO') syncData.status = 'CONCLUÍDO';
             else if (data.status === 'CANCELADA') syncData.status = 'CANCELADA';
             else syncData.status = 'AGUARDANDO';
          }

          if (Object.keys(syncData).length > 0) {
            await atualizarMontagemPorOp(ordemAntes.op, ordemAntes.maquinaId, ordemAntes.boca, syncData);
          }
        }
        // -----------------------------------

        return { success: true, maquinaFicouVazia, maquinaId };
      }),
    remover: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        assertOwnership(await getOrdemById(input.id), ctx.user.id, "Ordem");

        const ordens = await getOrdensPorUsuario(ctx.user.id);
        const ordemParaRemover = ordens.find(o => o.id === input.id);

        await removerOrdem(input.id);

        let maquinaFicouVazia = false;
        let maquinaId = null;

        if (ordemParaRemover && ordemParaRemover.maquinaId) {
          await verificarEAtualizarEstadoParadaMaquina(ctx.user.id, ordemParaRemover.maquinaId);
          
          const ordensRestantes = (await getOrdensPorUsuario(ctx.user.id)).filter(o => o.maquinaId === ordemParaRemover.maquinaId);
          if (ordensRestantes.length === 0) {
            maquinaFicouVazia = true;
            maquinaId = ordemParaRemover.maquinaId;
          }
        }

        // --- SINCRONIZAÇÃO COM MONTAGENS (Remoção) ---
        if (ordemParaRemover && ordemParaRemover.tipoProducao === 'MONTAGEM') {
            const montagens = await getMontagensPorUsuario(ctx.user.id);
            const montagem = montagens.find(m => 
                m.op === ordemParaRemover.op && 
                (ordemParaRemover.boca === null || m.boca === ordemParaRemover.boca)
            );
            if (montagem) {
                await removerMontagem(montagem.id);
            }
        }
        // ----------------------------------------------

        return { success: true,
    maquinaFicouVazia, maquinaId };
      }),
    buscarSimilares: protectedProcedure
      .input(z.object({
        referencia: z.string(),
        corBorracha: z.string().optional(),
      }))
      .query(({ ctx, input }) =>
        buscarOrdensSimilares(ctx.user.id, input.referencia, input.corBorracha)
      ),
  }),

  maquinas: router({
    listar: protectedProcedure.query(({ ctx }) =>
      getMaquinasPorUsuario(ctx.user.id)
    ),
    criar: protectedProcedure
      .input(z.object({
        nome: z.string(),
        descricao: z.string().optional(),
        tipo: z.string().optional(),
        bocas: z.number().optional(),
        larguraMaxima: z.number().optional(),
        alimentador: z.string().optional(),
        velocidadeMedia: z.number().optional(),
        produtosCompativeis: z.string().optional(),
      }))
      .mutation(({ ctx, input }) =>
        criarMaquina({
          userId: ctx.user.id,
          ...input,
        })
      ),
    atualizar: protectedProcedure
      .input(z.object({
        id: z.number(),
        nome: z.string().optional(),
        descricao: z.string().optional(),
        tipo: z.string().optional(),
        bocas: z.number().optional(),
        larguraMaxima: z.number().optional(),
        alimentador: z.string().optional(),
        velocidadeMedia: z.number().optional(),
        produtosCompativeis: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { id, ...data } = input;
        assertOwnership(await getMaquinaById(id), ctx.user.id, "Máquina");
        return atualizarMaquina(id, data);
      }),
    remover: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        assertOwnership(await getMaquinaById(input.id), ctx.user.id, "Máquina");
        return removerMaquina(input.id);
      }),
  }),

  produtos: router({
    listar: protectedProcedure.query(({ ctx }) =>
      getProdutosPorUsuario(ctx.user.id)
    ),
    criar: protectedProcedure
      .input(z.object({
        referencia: z.string(),
        nome: z.string(),
        metrosPorHora: z.number(),
        largura: z.string().optional(),
        cor: z.string().optional(),
        corBorracha: z.string().optional(),
        descricao: z.string().optional(),
      }))
      .mutation(({ ctx, input }) =>
        criarProduto({
          userId: ctx.user.id,
          referencia: input.referencia,
          nome: input.nome,
          metrosPorHora: input.metrosPorHora.toString(),
          largura: input.largura,
          cor: input.cor,
          corBorracha: input.corBorracha,
          descricao: input.descricao,
        })
      ),
    atualizar: protectedProcedure
      .input(z.object({
        id: z.number(),
        referencia: z.string().optional(),
        nome: z.string().optional(),
        metrosPorHora: z.string().optional(),
        largura: z.string().optional(),
        cor: z.string().optional(),
        corBorracha: z.string().optional(),
        descricao: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { id, ...data } = input;
        assertOwnership(await getProdutoById(id), ctx.user.id, "Produto");
        return atualizarProduto(id, data);
      }),
    remover: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        assertOwnership(await getProdutoById(input.id), ctx.user.id, "Produto");
        return removerProduto(input.id);
      }),
  }),

  montagens: router({
    
    listarTodas: protectedProcedure.query(async ({ ctx }) => {
      const { getDb } = await import("./db");
      const { montagens } = await import("../drizzle/schema");
      const { eq } = await import("drizzle-orm");
      const db = await getDb();
      if (!db) return [];
      return db.select().from(montagens).where(eq(montagens.userId, ctx.user.id));
    }),
    listar: protectedProcedure.query(({ ctx }) =>
      getMontagensPorUsuario(ctx.user.id)
    ),
    criar: protectedProcedure
      .input(z.object({
        maquinaId: z.number(),
        op: z.string(),
        boca: z.number().optional(),
        cliente: z.string().optional(),
        referencia: z.string().optional(),
        largura: z.string().optional(),
        cor: z.string().optional(),
        metros: z.string().optional(),
        entrada: z.string().optional().transform(val => val ? new Date(val) : undefined),
        saida: z.string().optional().transform(val => val ? new Date(val) : undefined),
        entrega: z.string().optional().transform(val => val ? new Date(val) : undefined),
        status: z.enum(["AGUARDANDO", "EM MONTAGEM", "CONCLUÍDO", "CANCELADA"]).optional(),
        prioridade: z.enum(["1°", "2°", "3°", "4°"]).optional(),
      }))
      .mutation(({ ctx, input }) =>
        criarMontagem({
          userId: ctx.user.id,
          ...input,
          entrada: parseSafeDate(input.entrada as any),
          saida: parseSafeDate(input.saida as any),
          entrega: parseSafeDate(input.entrega as any),
        })
      ),
    atualizar: protectedProcedure
      .input(z.object({
        id: z.number(),
        maquinaId: z.number().optional(),
        op: z.string().optional(),
        boca: z.number().optional(),
        cliente: z.string().optional(),
        referencia: z.string().optional(),
        largura: z.string().optional(),
        cor: z.string().optional(),
        metros: z.string().optional(),
        entrada: z.string().optional().transform(val => val ? new Date(val) : undefined),
        saida: z.string().optional().transform(val => val ? new Date(val) : undefined),
        entrega: z.string().optional().transform(val => val ? new Date(val) : undefined),
        status: z.enum(["AGUARDANDO", "EM MONTAGEM", "CONCLUÍDO", "CANCELADA"]).optional(),
        prioridade: z.enum(["1°", "2°", "3°", "4°"]).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { id, ...data } = input;
        assertOwnership(await getMontagemById(id), ctx.user.id, "Montagem");
        const updateData: any = { ...data };
        if (data.entrada !== undefined) updateData.entrada = parseSafeDate(data.entrada as any);
        if (data.saida !== undefined) updateData.saida = parseSafeDate(data.saida as any);
        if (data.entrega !== undefined) updateData.entrega = parseSafeDate(data.entrega as any);

        return atualizarMontagem(id, updateData);
      }),
    remover: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        assertOwnership(await getMontagemById(input.id), ctx.user.id, "Montagem");
        return removerMontagem(input.id);
      }),
    removerPorOp: protectedProcedure
      .input(z.object({ op: z.string(), boca: z.number().optional() }))
      .mutation(async ({ ctx, input }) => {
        const montagens = await getMontagensPorUsuario(ctx.user.id);
        // Se boca for fornecida, buscar por OP + boca; senão apenas por OP
        const montagem = montagens.find(m =>
          m.op === input.op &&
          (input.boca === undefined || m.boca === input.boca)
        );
        if (montagem) {
          return removerMontagem(montagem.id);
        }
        return { success: false };
      }),
    atualizarPorOp: protectedProcedure
      .input(z.object({
        op: z.string(),
        maquinaId: z.number(),
        boca: z.number().optional().nullable(),
        cliente: z.string().optional(),
        referencia: z.string().optional(),
        largura: z.string().optional(),
        cor: z.string().optional(),
        metros: z.string().optional(),
        entrada: z.string().optional().transform(val => val ? new Date(val) : undefined),
        saida: z.string().optional().transform(val => val ? new Date(val) : undefined),
        entrega: z.string().optional().transform(val => val ? new Date(val) : undefined),
        status: z.enum(["AGUARDANDO", "EM MONTAGEM", "CONCLUÍDO", "CANCELADA"]).optional(),
        prioridade: z.enum(["1°", "2°", "3°", "4°"]).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { op, maquinaId, boca, ...data } = input;
        assertOwnership(await getMaquinaById(maquinaId), ctx.user.id, "Máquina");
        const updateData: any = { ...data };
        if (data.entrada !== undefined) updateData.entrada = parseSafeDate(data.entrada as any);
        if (data.saida !== undefined) updateData.saida = parseSafeDate(data.saida as any);
        if (data.entrega !== undefined) updateData.entrega = parseSafeDate(data.entrega as any);

        return atualizarMontagemPorOp(op, maquinaId, boca, updateData);
      }),
  }),

  prioridades: router({
    listar: protectedProcedure.query(({ ctx }) =>
      getPrioridadesPorUsuario(ctx.user.id)
    ),
    criar: protectedProcedure
      .input(z.object({
        tearId: z.number(),
        referencia: z.string().optional(),
        cliente: z.string().optional(),
        cor: z.string().optional(),
        observacoes: z.string().optional(),
        ordem: z.number().optional(),
        status: z.enum(["urgente", "prioridade"]).optional(),
        data: z.string(),
      }))
      .mutation(({ ctx, input }) =>
        criarPrioridade({
          userId: ctx.user.id,
          tearId: input.tearId,
          referencia: input.referencia || null,
          cliente: input.cliente || null,
          cor: input.cor || null,
          observacoes: input.observacoes || null,
          ordem: input.ordem || 1,
          status: input.status || "prioridade",
          data: parseSafeDate(input.data) || new Date(),
        })
      ),
    atualizar: protectedProcedure
      .input(z.object({
        id: z.number(),
        tearId: z.number().optional(),
        op: z.string().max(255).optional().nullable(),
        referencia: z.string().optional().nullable(),
        cliente: z.string().optional().nullable(),
        cor: z.string().optional().nullable(),
        observacoes: z.string().max(2000).optional().nullable(),
        ordem: z.number().optional(),
        status: z.enum(["urgente", "prioridade"]).optional(),
        data: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { id, ...rest } = input;
        assertOwnership(await getPrioridadeById(id), ctx.user.id, "Prioridade");
        const updateData: any = { ...rest };
        if (updateData.data !== undefined) {
          updateData.data = parseSafeDate(updateData.data);
        }
        return atualizarPrioridade(id, updateData);
      }),
    remover: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        assertOwnership(await getPrioridadeById(input.id), ctx.user.id, "Prioridade");
        return removerPrioridade(input.id);
      }),
    limparDia: protectedProcedure
      .mutation(({ ctx }) => limparPrioridadesDoDia(ctx.user.id)),
  }),


  // ============================================================
  // ROTAS DE IA - APRENDIZADO DE MÁQUINA
  // ============================================================
  programacoes: router({
    criar: protectedProcedure
      .input(z.object({
        op: z.string(),
        cliente: z.string().optional(),
        referencia: z.string().optional(),
        largura: z.string().optional(),
        cor: z.string().optional(),
        corBorracha: z.string().optional(),
        metros: z.number().optional(),
        tipoProducao: z.enum(["REPOSICAO", "MONTAGEM"]),
        dataEntrada: z.string().optional(),
        dataEntrega: z.string().optional(),
        dataSaida: z.string().optional(),
        instrucoes: z.string().optional(),
        maquinaId: z.number(),
        tearNome: z.string().optional(),
        tearSugerido: z.string().optional(),
        aceitouSugestao: z.boolean(),
        bocas: z.array(z.number()),
        motivo: z.string().optional(),
        motivosDetalhados: z.array(z.string()).optional(),
        resumo: z.string().optional(),
        ordemIds: z.array(z.number()),
        bocasSugeridas: z.number().optional(),
        metrosPorHora: z.number().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        // Retrato das ordens no momento do lançamento, para comparar depois
        const ordens = await getOrdensPorIdsComRemovidas(ctx.user.id, input.ordemIds);
        const retrato = ordens.map(retratoDaOrdem);
        return criarProgramacao({
          userId: ctx.user.id,
          op: input.op,
          cliente: input.cliente,
          referencia: input.referencia,
          largura: input.largura,
          cor: input.cor,
          corBorracha: input.corBorracha,
          metros: input.metros !== undefined ? Math.round(input.metros) : 0,
          tipoProducao: input.tipoProducao,
          dataEntrada: parseSafeDate(input.dataEntrada),
          dataEntrega: parseSafeDate(input.dataEntrega),
          dataSaida: parseSafeDate(input.dataSaida),
          instrucoes: input.instrucoes,
          maquinaId: input.maquinaId,
          tearNome: input.tearNome,
          tearSugerido: input.tearSugerido,
          aceitouSugestao: input.aceitouSugestao,
          bocas: JSON.stringify(input.bocas),
          motivo: input.motivo,
          motivosDetalhados: JSON.stringify(input.motivosDetalhados ?? []),
          resumo: input.resumo,
          ordemIds: JSON.stringify(ordens.map(o => o.id)),
          ordensCriadas: JSON.stringify(retrato),
          bocasSugeridas: input.bocasSugeridas !== undefined ? Math.round(input.bocasSugeridas) : null,
          metrosPorHora: input.metrosPorHora !== undefined ? Math.round(input.metrosPorHora) : null,
        });
      }),
    // Observações para o aprendizado: o que a IA sugeriu x o que o PCP deixou
    // valendo (já contando trocas de tear e bocas feitas depois do lançamento).
    observacoes: protectedProcedure.query(async ({ ctx }) => {
      const { carregarObservacoesPcp } = await import("./agente");
      return carregarObservacoesPcp(ctx.user.id);
    }),
    listar: protectedProcedure.query(async ({ ctx }) => {
      const lista = await listarProgramacoes(ctx.user.id, 50);
      if (lista.length === 0) return [];

      const lerJson = <T,>(valor: string | null, padrao: T): T => {
        try { return valor ? JSON.parse(valor) as T : padrao; } catch { return padrao; }
      };

      const todosIds = Array.from(new Set(lista.flatMap(p => lerJson<number[]>(p.ordemIds, []))));
      const [ordensAtuais, maquinasTodas] = await Promise.all([
        getOrdensPorIdsComRemovidas(ctx.user.id, todosIds),
        getMaquinasComRemovidas(ctx.user.id),
      ]);
      const ordemPorId = new Map(ordensAtuais.map(o => [o.id, o]));
      const nomeMaquina = (id: number | null | undefined) =>
        maquinasTodas.find(m => m.id === id)?.nome ?? (id ? `Tear ${id}` : "-");

      return lista.map(p => {
        const retratos = lerJson<RetratoOrdem[]>(p.ordensCriadas, []);
        const alteracoes: string[] = [];
        let ultimaAlteracao: Date | null = null;

        for (const antes of retratos) {
          const atual = ordemPorId.get(antes.id);
          const rotulo = `Boca ${antes.boca ?? "-"}`;
          if (!atual) continue;
          const mudou: string[] = [];
          if (atual.deletedAt) {
            mudou.push("ordem removida");
          } else {
            const agora = retratoDaOrdem(atual);
            if (agora.maquinaId !== antes.maquinaId) mudou.push(`tear: ${nomeMaquina(antes.maquinaId)} → ${nomeMaquina(agora.maquinaId)}`);
            if (agora.boca !== antes.boca) mudou.push(`boca: ${antes.boca ?? "-"} → ${agora.boca ?? "-"}`);
            if (agora.status !== antes.status) mudou.push(`status: ${antes.status} → ${agora.status}`);
            if (agora.metros !== antes.metros) mudou.push(`metros: ${antes.metros} → ${agora.metros}`);
            if (agora.op !== antes.op) mudou.push(`OP: ${antes.op} → ${agora.op}`);
            if ((agora.cliente || "") !== (antes.cliente || "")) mudou.push(`cliente: ${antes.cliente || "-"} → ${agora.cliente || "-"}`);
            if ((agora.cor || "") !== (antes.cor || "")) mudou.push(`cor: ${antes.cor || "-"} → ${agora.cor || "-"}`);
            if ((agora.corBorracha || "") !== (antes.corBorracha || "")) mudou.push(`cor da borracha: ${antes.corBorracha || "-"} → ${agora.corBorracha || "-"}`);
            if (agora.dataEntrada !== antes.dataEntrada) mudou.push(`entrada: ${dataBr(antes.dataEntrada)} → ${dataBr(agora.dataEntrada)}`);
            if (agora.dataSaida !== antes.dataSaida) mudou.push(`saída: ${dataBr(antes.dataSaida)} → ${dataBr(agora.dataSaida)}`);
            if (agora.dataEntrega !== antes.dataEntrega) mudou.push(`entrega: ${dataBr(antes.dataEntrega)} → ${dataBr(agora.dataEntrega)}`);
            if ((agora.observacoes || "") !== (antes.observacoes || "")) mudou.push(`anotações: ${agora.observacoes ? `"${agora.observacoes}"` : "apagadas"}`);
          }
          if (mudou.length > 0) {
            alteracoes.push(`${rotulo}: ${mudou.join("; ")}`);
            const quando = atual.deletedAt ?? atual.updatedAt;
            if (quando && (!ultimaAlteracao || quando > ultimaAlteracao)) ultimaAlteracao = quando;
          }
        }

        return {
          id: p.id,
          createdAt: p.createdAt,
          op: p.op,
          cliente: p.cliente,
          referencia: p.referencia,
          largura: p.largura,
          cor: p.cor,
          corBorracha: p.corBorracha,
          metros: p.metros,
          tipoProducao: p.tipoProducao,
          dataEntrada: p.dataEntrada,
          dataEntrega: p.dataEntrega,
          dataSaida: p.dataSaida,
          instrucoes: p.instrucoes,
          tearNome: p.tearNome || nomeMaquina(p.maquinaId),
          tearSugerido: p.tearSugerido,
          aceitouSugestao: p.aceitouSugestao,
          bocas: lerJson<number[]>(p.bocas, []),
          motivo: p.motivo,
          motivosDetalhados: lerJson<string[]>(p.motivosDetalhados, []),
          resumo: p.resumo,
          ordens: retratos,
          alteracoes,
          ultimaAlteracao,
        };
      });
    }),
  }),

  ia: router({
    // Registrar edição manual (chamado quando usuário altera manualmente)
    registrarEdicaoManual: protectedProcedure
      .input(z.object({
        maquinaId: z.number(),
        tearNome: z.string(),
        bocaAtribuida: z.number(),
        totalBocasMaquina: z.number(),
        referencia: z.string(),
        largura: z.string().optional(),
        cor: z.string().optional(),
        corBorracha: z.string().optional(),
        metros: z.number().optional(),
        cliente: z.string().optional(),
        tipoProducao: z.enum(["REPOSICAO", "MONTAGEM"]).optional(),
        tipoEdicao: z.string(),
        referenciasVizinhas: z.string().optional(),
      }))
      .mutation(({ ctx, input }) =>
        registrarEdicaoManual(ctx.user.id, input)
      ),

    // Registrar decisão de programação (chamado ao confirmar programação)
    registrarDecisao: protectedProcedure
      .input(z.object({
        maquinaId: z.number(),
        tearNome: z.string(),
        bocaAtribuida: z.number(),
        totalBocasMaquina: z.number(),
        referencia: z.string(),
        largura: z.string().optional(),
        cor: z.string().optional(),
        corBorracha: z.string().optional(),
        metros: z.number().optional(),
        cliente: z.string().optional(),
        tipoProducao: z.enum(["REPOSICAO", "MONTAGEM"]).optional(),
        foiSugestaoIA: z.boolean().optional(),
        usuarioAceitouSugestao: z.boolean().optional(),
        tearSugeridoPelaIA: z.string().optional(),
        bocaSugeridaPelaIA: z.number().optional(),
        tempoEstimadoMinutos: z.number().optional(),
        referenciasVizinhas: z.string().optional(),
        larguraVizinhas: z.string().optional(),
        coresVizinhas: z.string().optional(),
        corBorrachaVizinhas: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        // 1. Registrar a decisão no histórico
        await registrarDecisao({
          userId: ctx.user.id,
          ...input,
          tipoProducao: input.tipoProducao || "REPOSICAO",
          foiSugestaoIA: input.foiSugestaoIA || false,
        });

        // 2. Atualizar padrão de alocação
        await atualizarPadraoAlocacao(ctx.user.id, {
          referencia: input.referencia,
          maquinaId: input.maquinaId,
          tearNome: input.tearNome,
          larguraPreferida: input.largura,
          corBorrachaPreferida: input.corBorracha,
        });

        // 3. Atualizar regras de compatibilidade com vizinhos
        if (input.referenciasVizinhas) {
          try {
            const vizinhas = JSON.parse(input.referenciasVizinhas) as string[];
            for (const refVizinha of vizinhas) {
              if (refVizinha !== input.referencia) {
                await atualizarRegraCompatibilidade(ctx.user.id, {
                  referencia1: input.referencia,
                  referencia2: refVizinha,
                  maquinaId: input.maquinaId,
                });
              }
            }
          } catch (e) {
            // Ignorar erro de parse
          }
        }

        return { success: true };
      }),

    // Buscar padrões aprendidos para uma referência
    buscarPadroes: protectedProcedure
      .input(z.object({
        referencia: z.string().optional(),
      }))
      .query(({ ctx, input }) =>
        buscarPadroesAlocacao(ctx.user.id, input.referencia)
      ),

    // Buscar histórico de decisões
    buscarHistorico: protectedProcedure
      .input(z.object({
        referencia: z.string().optional(),
      }))
      .query(({ ctx, input }) =>
        buscarHistoricoDecisoes(ctx.user.id, input.referencia)
      ),

    // Obter estatísticas da IA
    estatisticas: protectedProcedure
      .query(({ ctx }) => obterEstatisticasIA(ctx.user.id)),

    // Recalcular scores (pode ser chamado periodicamente)
    recalcularScores: protectedProcedure
      .mutation(({ ctx }) => recalcularScoresAgrupamento(ctx.user.id)),

    // Marcar produção como concluída (feedback para IA)
    marcarConclusao: protectedProcedure
      .input(z.object({
        maquinaId: z.number(),
        referencia: z.string(),
        sucesso: z.boolean(),
        tempoRealMinutos: z.number().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        // Atualizar padrão com feedback de sucesso/falha
        const tearNome = `TEAR-${String(input.maquinaId).padStart(2, '0')}`;
        await atualizarPadraoAlocacao(ctx.user.id, {
          referencia: input.referencia,
          maquinaId: input.maquinaId,
          tearNome,
          sucesso: input.sucesso,
        });
        return { success: true };
      }),
  }),

  // ==================== PARADAS / OEE ====================
  paradas: router({
    listar: protectedProcedure.query(async ({ ctx }) => {
      // O painel sempre reflete a produção de agora: tear produzindo não está parado; sem produção, está.
      try { await sincronizarParadasComProducao(ctx.user.id); } catch (erro) { console.error("[Paradas] Falha ao sincronizar com a produção:", erro); }
      return listarParadas(ctx.user.id);
    }),
    iniciar: protectedProcedure
      .input(z.object({
        maquinaId: z.number(),
        motivo: z.string()
      }))
      .mutation(({ ctx, input }) =>
        registrarParada({
          userId: ctx.user.id,
          maquinaId: input.maquinaId,
          motivo: input.motivo,
          inicio: new Date()
        })
      ),
    finalizar: protectedProcedure
      .input(z.object({
        id: z.number(),
        observacoes: z.string().max(2000).optional()
      }))
      .mutation(({ ctx, input }) =>
        // Só finaliza parada do próprio usuário
        finalizarParada(input.id, {
          fim: new Date(),
          observacoes: input.observacoes
        }, ctx.user.id)
      )
  }),

  // ==================== ASSISTENTE / PCP OS ====================
  ai: router({
    // Lê uma ordem de produção enviada como arquivo (PDF/imagem) ou foto do celular.
    // Só devolve os dados conferidos: quem preenche e confirma é a tela, com o PCP.
    lerOrdem: protectedProcedure
      .input(z.object({
        arquivoBase64: z.string().min(100, "Arquivo vazio").max(TAMANHO_MAXIMO_BASE64, "Arquivo grande demais (máximo de 4 MB)"),
        tipoMime: z.enum(TIPOS_ACEITOS),
        nomeArquivo: z.string().max(200).optional(),
        hoje: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const produtos = await getProdutosPorUsuario(ctx.user.id);
        try {
          return await lerOrdemDeProducao({
            arquivoBase64: input.arquivoBase64,
            tipoMime: input.tipoMime,
            nomeArquivo: input.nomeArquivo,
            hoje: input.hoje || new Date().toISOString().slice(0, 10),
            produtos: produtos.map(p => ({
              referencia: p.referencia, nome: p.nome, largura: p.largura, cor: p.cor, corBorracha: p.corBorracha,
            })),
          });
        } catch (erro: any) {
          throw new TRPCError({ code: "BAD_REQUEST", message: erro?.message || "Não foi possível ler a ordem." });
        }
      }),

    // Lê uma ficha técnica de produto (PDF/imagem/foto). Só devolve os dados: quem cadastra é a tela, com o usuário.
    lerFichaTecnica: protectedProcedure
      .input(z.object({
        arquivoBase64: z.string().min(100, "Arquivo vazio").max(TAMANHO_MAXIMO_BASE64, "Arquivo grande demais (máximo de 4 MB)"),
        tipoMime: z.enum(TIPOS_ACEITOS),
        nomeArquivo: z.string().max(200).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const produtos = await getProdutosPorUsuario(ctx.user.id);
        try {
          return await lerFichaTecnica({
            arquivoBase64: input.arquivoBase64,
            tipoMime: input.tipoMime,
            nomeArquivo: input.nomeArquivo,
            referenciasCadastradas: produtos.map(p => p.referencia),
          });
        } catch (erro: any) {
          throw new TRPCError({ code: "BAD_REQUEST", message: erro?.message || "Não foi possível ler a ficha técnica." });
        }
      }),

    analisar: protectedProcedure
      .mutation(async ({ ctx }) => {
        const { invokeOpenAIChat, openAiTools, executeToolCall } = await import("./ai");
        const { getOrdensPorUsuario, getMaquinasPorUsuario, listarParadas } = await import("./db");

        const ordens = await getOrdensPorUsuario(ctx.user.id);
        const maquinas = await getMaquinasPorUsuario(ctx.user.id);
        const paradas = await listarParadas(ctx.user.id);

        const activeStops = paradas.filter(p => !p.fim);
        const delayedOrders = ordens.filter(o => o.dataEntrega && new Date(o.dataEntrega) < new Date() && o.status !== "CONCLUÍDO");

        const systemPrompt = `Você é um Assistente de Produção Têxtil PCP OS AI.
Por favor extraia no seu banco de dados atual:\n
1. A quantidade de máquinas (Temos ${maquinas.length})
2. Quais máquinas estão ociosas: ${activeStops.length > 0 ? activeStops.map(p => `Máquina ${p.maquinaId} parada por ${p.motivo}`).join(", ") : "Nenhuma parada!"}
3. O cenário das Ordens: ${ordens.filter(o => o.status !== "CONCLUÍDO").length} ativas no geral, com ${delayedOrders.length} ordens ATRASADAS.

Você DEVE estruturar essa análise num pequeno parágrafo cordial (começando com "Bom dia!" ou "Olá! Hoje temos...").
Identifique eventuais gargalos (exemplo: referências muito concentradas, OPs atrasadas, máquinas paradas ativas) e faça sugestões (ex: mover alguma OP, resolver paradas, e etc).

Não devolva nenhuma lista gigante. Produza um Output direto, gerencial e analítico usando apenas bold. 

EXEMPLO DE RESPOSTA MODELO:
"Bom dia! Hoje temos 4 máquinas que ficarão ociosas antes do almoço e 12 ordens urgentes. Sugiro mover a referência EL373 para a máquina 3 para evitar gargalos."`;

        let messages: any[] = [
          { role: "system", content: systemPrompt },
          { role: "user", content: "Por favor, analise a produção com os dados atuais." }
        ];

        try {
          let response = await invokeOpenAIChat(messages, openAiTools);
          let message = response.choices[0].message;

          let cycle = 0;
          while (message.tool_calls && cycle < 3) {
            messages.push(message);

            for (const toolCall of message.tool_calls) {
              const res = await executeToolCall(toolCall, ctx.user.id);
              messages.push({
                role: "tool",
                tool_call_id: toolCall.id,
                name: toolCall.function.name,
                content: JSON.stringify(res)
              });
            }

            response = await invokeOpenAIChat(messages, openAiTools);
            message = response.choices[0].message;
            cycle++;
          }

          return { success: true, content: message.content || "Análise concluída invisivelmente." };

        } catch (e: any) {
          return {
            success: false, content: e.message.includes('API_KEY') || e.message.includes('FetchError') || e.message.includes('Erro na API')
              ? "Bom dia! Simulando em base de demonstração pois a chave segura `OPENAI_API_KEY` não está configurada enviando sinal ao servidor.\n\n*Hoje temos 4 máquinas que ficarão ociosas antes do almoço e 12 ordens urgentes.* Sugiro mover a referência EL373 para a máquina 3 ou preencher as lacunas ociosas para evitar gargalos. Clique ou execute as ferramentas caso o servidor já possua autorização com IA ativa."
              : `Erro na análise de IA: ${e.message}`
          };
        }
      }),

    chat: protectedProcedure
      .input(z.object({
        messages: z.array(z.any()).max(400),
        // Tela em que o usuário está, para o assistente entender "aqui" e "essa tela"
        pagina: z.string().max(60).optional(),
        // Foto ou arquivo enviado junto com a última mensagem (ex.: foto de uma ordem em papel)
        anexo: z.object({
          arquivoBase64: z.string().min(100, "Arquivo vazio").max(TAMANHO_MAXIMO_BASE64, "Arquivo grande demais (máximo de 4 MB)"),
          tipoMime: z.enum(TIPOS_ACEITOS),
          nomeArquivo: z.string().max(200).optional(),
        }).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        try {
          const { rodarAgente } = await import("./agente");
          return { success: true, newMessages: await rodarAgente(ctx.user.id, input.messages, input.pagina, input.anexo) };
        } catch (e: any) {
          console.error("[Agente] Erro na conversa:", e?.message);
          return { success: false, error: e?.message || "Não foi possível falar com o assistente." };
        }
      })
  }),

  montagemOperadores: router({
    listarOperadores: protectedProcedure.query(({ ctx }) => listarOperadores(ctx.user.id)),
    criarOperador: protectedProcedure
      .input(z.object({ nome: z.string().min(2) }))
      .mutation(({ ctx, input }) => criarOperador({ userId: ctx.user.id, nome: input.nome, ativo: true })),
    atualizarOperador: protectedProcedure
      .input(z.object({ id: z.number(), nome: z.string().min(2) }))
      .mutation(({ ctx, input }) => atualizarOperador(input.id, ctx.user.id, { nome: input.nome })),
    excluirOperador: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ ctx, input }) => excluirOperador(input.id, ctx.user.id)),
    getMontagensAtivas: protectedProcedure.query(({ ctx }) => getMontagensEmAndamento(ctx.user.id)),
    getTodasMontagens: protectedProcedure.query(({ ctx }) => getTodasMontagensRegistradas(ctx.user.id)),
    iniciarMontagem: protectedProcedure
      .input(z.object({ maquinaId: z.number(), operadorId: z.number() }))
      .mutation(({ ctx, input }) => startMontagem({ userId: ctx.user.id, maquinaId: input.maquinaId, operadorId: input.operadorId })),
    pausarMontagem: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        assertOwnership(await getRegistroMontagemById(input.id), ctx.user.id, "Registro de montagem");
        return pauzMontagem(input.id);
      }),
    retomarMontagem: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        assertOwnership(await getRegistroMontagemById(input.id), ctx.user.id, "Registro de montagem");
        return resumeMontagem(input.id);
      }),
    concluirMontagem: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        assertOwnership(await getRegistroMontagemById(input.id), ctx.user.id, "Registro de montagem");
        return concluirMontagem(input.id);
      }),
    excluirRegistroMontagem: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        assertOwnership(await getRegistroMontagemById(input.id), ctx.user.id, "Registro de montagem");
        return removerRegistroMontagem(input.id);
      }),
  })
});

export type AppRouter = typeof appRouter;
