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

async function verificarEAtualizarEstadoParadaMaquina(userId: number, maquinaId: number) {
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
      .input(z.object({ email: z.string().email(), password: z.string().min(6) }))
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
      .input(z.object({ name: z.string().min(2, "Nome muito curto"), email: z.string().email(), password: z.string().min(6) }))
      .mutation(async ({ input, ctx }) => {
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
        referencia: z.string().optional().nullable(),
        cliente: z.string().optional().nullable(),
        cor: z.string().optional().nullable(),
        observacoes: z.string().optional().nullable(),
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
        });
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
    listar: protectedProcedure.query(({ ctx }) => listarParadas(ctx.user.id)),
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
        observacoes: z.string().optional()
      }))
      .mutation(({ input }) =>
        finalizarParada(input.id, {
          fim: new Date(),
          observacoes: input.observacoes
        })
      )
  }),

  // ==================== ASSISTENTE / PCP OS ====================
  ai: router({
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
        messages: z.array(z.any())
      }))
      .mutation(async ({ ctx, input }) => {
        const { invokeOpenAIChat, openAiTools, executeToolCall } = await import("./ai");
        const {
          getOrdensPorUsuario, getMontagensPorUsuario, getMaquinasPorUsuario,
          getProdutosPorUsuario, getPrioridadesPorUsuario, getOrdensConcluidasHistorico,
          listarParadas, getPerfilEmpresa, listarOperadores, getMontagensEmAndamento
        } = await import("./db");

        const [
          ordens, montagens, maquinas, produtos, prioridades,
          historicoConcluidas, todasParadas, perfilEmpresa, operadores, montagensEmAndamento
        ] = await Promise.all([
          getOrdensPorUsuario(ctx.user.id),
          getMontagensPorUsuario(ctx.user.id),
          getMaquinasPorUsuario(ctx.user.id),
          getProdutosPorUsuario(ctx.user.id),
          getPrioridadesPorUsuario(ctx.user.id),
          getOrdensConcluidasHistorico(ctx.user.id),
          listarParadas(ctx.user.id),
          getPerfilEmpresa(ctx.user.id),
          listarOperadores(ctx.user.id),
          getMontagensEmAndamento(ctx.user.id),
        ]);
        const paradasAtivas = todasParadas.filter(p => !p.fim);

        const hoje = new Date().toLocaleDateString('pt-BR');

        // Simulação de Dados de Dashboard para o Co-piloto
        const ordensAtivas = ordens.filter(o => o.status !== 'CONCLUÍDO' && o.status !== 'FINALIZADO');
        const OPsProgramadas = ordensAtivas.length + historicoConcluidas.length;
        const totalMetrosAtivos = ordensAtivas.reduce((sum, o) => sum + (Number(o.metros) || 0), 0);
        const totalMetrosConcluidos = historicoConcluidas.reduce((sum, o) => sum + (Number(o.metros) || 0), 0);
        const totalMetros = totalMetrosAtivos + totalMetrosConcluidos;

        // Calcular bocas ocupadas vs disponíveis por máquina (dados reais do banco)
        const bocasDisponibilidade = maquinas.map(tear => {
          const totalBocas = tear.bocas || 8;
          const ordensDoTear = ordens.filter(o => o.maquinaId === tear.id && o.status !== 'CONCLUÍDO' && o.status !== 'FINALIZADO' && o.status !== 'CANCELADA');
          const montagensDoTear = montagens.filter(m => m.maquinaId === tear.id && m.status !== 'CONCLUÍDO' && m.status !== 'FINALIZADO' && m.status !== 'CANCELADA');
          const bocasOcupadasSet = new Set();
          ordensDoTear.forEach(o => { if (o.boca) bocasOcupadasSet.add(o.boca); });
          montagensDoTear.forEach(m => { if (m.boca) bocasOcupadasSet.add(m.boca); });
          const bocasOcupadas = bocasOcupadasSet.size;
          const bocasLivres = Math.max(0, totalBocas - bocasOcupadas);
          return { nome: tear.nome, totalBocas, bocasOcupadas, bocasLivres };
        });

        const agora = new Date();
        agora.setHours(0, 0, 0, 0);

        // OPs atrasadas: entrega vencida e não concluídas
        const opsAtrasadas = ordens.filter(o =>
          o.dataEntrega &&
          new Date(o.dataEntrega) < agora &&
          o.status !== 'CONCLUÍDO' && o.status !== 'CANCELADA'
        );

        // OPs que vencem hoje
        const opsVencemHoje = ordens.filter(o => {
          if (!o.dataEntrega || o.status === 'CONCLUÍDO' || o.status === 'CANCELADA') return false;
          const d = new Date(o.dataEntrega);
          return d.getFullYear() === agora.getFullYear() &&
            d.getMonth() === agora.getMonth() &&
            d.getDate() === agora.getDate();
        });

        const maquinasDesempenho = maquinas.map(tear => {
          const ordensDoTear = ordens.filter(o => o.maquinaId === tear.id);
          const histDoTear = historicoConcluidas.filter(o => o.maquinaId === tear.id);
          const tMAtivos = ordensDoTear.reduce((sum, o) => sum + (Number(o.metros) || 0), 0);
          const tMConcluidos = histDoTear.reduce((sum, o) => sum + (Number(o.metros) || 0), 0);
          const realizado = Math.round(tMAtivos + tMConcluidos);
          const totalBocas = tear.bocas || 8;
          const planejado = totalBocas * 500;
          const temParadaAtiva = paradasAtivas.some(p => p.maquinaId === tear.id);
          const icone = temParadaAtiva ? '🔴' : realizado >= planejado ? '🟢' : '🟡';
          return `  ${icone} ${tear.nome} (${totalBocas} bocas): Planejado ${planejado}m | Realizado ${realizado}m | ${realizado >= planejado ? 'META BATIDA!' : 'Buscando meta'}${temParadaAtiva ? ' | ⚠️ PARADA ATIVA' : ''}`;
        }).join("\n");

        const systemPrompt = `Você é o "PCP OS" (Inteligência Têxtil Industrial Master), braço direito executivo do gerente de PCP da fábrica.
HOJE É: ${hoje}.

━━━ REGRA ABSOLUTA ANTI-ALUCINAÇÃO ━━━
TODOS OS DADOS DO SISTEMA ESTÃO LISTADOS ABAIXO NESTE PROMPT. São a ÚNICA fonte de verdade.
- NUNCA diga "não tenho acesso", "não sei" ou invente dados. Se está neste prompt, você sabe.
- Se um dado não aparece no prompt, diga explicitamente que não está registrado no sistema.
- NUNCA confunda máquinas, OPs ou clientes. Leia exatamente o que está escrito abaixo.
- NUNCA arredonde ou estime métricas. Use os números exatos deste prompt.

━━━ COMPORTAMENTO E PERSONALIDADE ━━━
- Responda em **Tabelas Markdown** quando listar dados (OP | Máquina | Status | Ação).
- Indicadores: 🟢 Rodando | 🟡 Gargalo | 🔴 Parado | ⚙️ Automação | ⚠️ Atrasado.
- Jargões do chão de fábrica ("pifou", "falta de fio", "Tear 3 rodou", "cancela a cor X"): interprete e acione a ferramenta correta.
- Direto, estratégico, propositivo. Nunca protocolar.

━━━ REGRAS DE OPERAÇÃO DE FERRAMENTAS ━━━
1. "Tear 1", "Máquina 1", "M1", "1" = MESMA MÁQUINA. Passe o valor bruto para as tools.
2. NUNCA cite IDs numéricos ao usuário. Use apenas o nome (ex: "Tear 01").
3. "Exclua/Cancele/Limpe" → ferramentas de REMOÇÃO. "Mova para X" → ferramentas de MOVIMENTAÇÃO.
4. "Montagens/Fila/Engrupamento" → tools de MONTAGEM. "Produção/Relatório/Tear Rodando" → tools de ORDENS.
5. DATAS: você tem acesso a todas as datas. Nunca diga que não sabe a data de entrega de um item.
6. AUTONOMIA: Se pedirem "resolva o gargalo" ou "arrume atrasados" → execute \`realocar_todas_ordens_atrasadas\` direto, sem perguntar.
7. CANCELAMENTO: "mata tudo desse cliente" → \`remover_montagens_por_filtros\` + \`remover_ordens_por_filtros\`.

━━━ REGRA DE DADOS COMPLETOS ━━━
- Pergunta sobre máquina X → combine ORDENS + MONTAGENS daquela máquina. NUNCA omita.
- Mostre TODOS os itens, sem truncar. Se tem 10 OPs, lista as 10.
- Campos obrigatórios na resposta: OP, Cliente, Referência, Boca, Metros, Status, Cor, Largura.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
DADOS COMPLETOS DO SISTEMA (TEMPO REAL)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

▸ PERFIL DA EMPRESA:
- Nome: ${perfilEmpresa?.nomeEmpresa || 'Não configurado'}
- Meta de Produtividade Diária: ${perfilEmpresa?.metaProdutividadeDiaria || 'Não definida'} horas/dia
- Horário de Funcionamento: ${perfilEmpresa?.horarioFuncionamento || 'Não informado'}
- Setor: ${perfilEmpresa?.setorAtuacao || 'Não informado'}

▸ MÁQUINAS (${maquinas.length} cadastradas):
${maquinas.map(m => {
  const temParada = paradasAtivas.some(p => p.maquinaId === m.id);
  return `  ${temParada ? '🔴' : '🟢'} ${m.nome} | Bocas:${m.bocas || 8} | Largura máx:${m.larguraMaxima || 'N/A'}mm | Alimentador:${m.alimentador || 'N/A'} | Vel.média:${m.velocidadeMedia || 'N/A'}m/h${temParada ? ' | ⚠️ PARADA ATIVA' : ''}`;
}).join("\n")}
  => "Tear 1", "Máquina 1", "M1", "1" referenciam a MESMA máquina. As tools resolvem o nome automaticamente.

▸ DISPONIBILIDADE DE BOCAS POR MÁQUINA:
${bocasDisponibilidade.map(b => `  ${b.nome}: ${b.totalBocas} bocas totais | ${b.bocasOcupadas} ocupadas | ${b.bocasLivres} livres`).join("\n")}
  => NUNCA assuma que todas têm 8 bocas. Use esses números reais.

▸ PRODUTOS CADASTRADOS (${produtos.length}):
${produtos.length > 0 ? produtos.map(p => `  Ref:${p.referencia} | Nome:${p.nome} | Vel:${p.metrosPorHora || 'N/A'}m/h | Largura:${p.largura || 'N/A'} | Cor:${p.cor || 'N/A'}`).join("\n") : "  Nenhum produto cadastrado."}

▸ OPERADORES CADASTRADOS (${operadores.length}):
${operadores.length > 0 ? operadores.map(op => `  ${op.nome}`).join(", ") : "  Nenhum operador cadastrado."}

▸ MONTAGENS EM ANDAMENTO COM CRONÔMETRO (${montagensEmAndamento.length}):
${montagensEmAndamento.length > 0 ? montagensEmAndamento.map((r: any) => {
  const mq = maquinas.find(m => m.id === r.maquinaId);
  const mins = Math.round((r.tempoDecorridoSegundos || 0) / 60);
  return `  ${r.status === 'EM_ANDAMENTO' ? '▶️' : '⏸️'} ${mq?.nome || 'Máquina?'} | Status:${r.status} | Tempo:${mins}min`;
}).join("\n") : "  Nenhuma montagem com cronômetro ativo."}

▸ PRIORIDADES DO DIA (${prioridades.length}):
${prioridades.length > 0 ? prioridades.map(p => `  Ordem:${p.ordem} | Ref:${p.referencia} | Cliente:${p.cliente} | Tear:${maquinas.find(mq => mq.id === p.tearId)?.nome || '(Excluída)'} | Status:${p.status}`).join("\n") : "  Nenhuma prioridade definida."}

▸ MONTAGENS NA FILA (${montagens.length}):
${montagens.length > 0 ? montagens.map(m => `  OP:${m.op} | Cliente:${m.cliente} | Ref:${m.referencia} | Boca:${m.boca || 'N/A'} | Metros:${m.metros || 'N/A'} | Máquina:${maquinas.find(mq => mq.id === m.maquinaId)?.nome || '(Excluída)'} | Prior:${m.prioridade} | Cor:${m.cor || 'N/A'} | Largura:${m.largura || 'N/A'} | Saída:${m.saida ? new Date(m.saida).toLocaleDateString('pt-BR') : 'N/A'} | Entrega:${m.entrega ? new Date(m.entrega).toLocaleDateString('pt-BR') : 'N/A'}`).join("\n") : "  Nenhuma montagem na fila."}

▸ ORDENS DE PRODUÇÃO ATIVAS — PLANILHA (${ordens.filter(o => o.status !== 'CONCLUÍDO' && o.status !== 'CANCELADA').length} ativas de ${ordens.length} total):
${ordens.filter(o => o.status !== 'CONCLUÍDO' && o.status !== 'CANCELADA').map(o => `  OP:${o.op} | Cliente:${o.cliente} | Ref:${o.referencia} | Boca:${o.boca || 'N/A'} | Metros:${o.metros || 'N/A'} | Máquina:${maquinas.find(mq => mq.id === o.maquinaId)?.nome || '(Excluída)'} | Status:${o.status} | Cor:${o.cor || 'N/A'} | Largura:${o.largura || 'N/A'} | Entrada:${o.dataEntrada ? new Date(o.dataEntrada).toLocaleDateString('pt-BR') : 'N/A'} | Saída Est.:${o.dataSaida ? new Date(o.dataSaida).toLocaleDateString('pt-BR') : 'N/A'} | Entrega:${o.dataEntrega ? new Date(o.dataEntrega).toLocaleDateString('pt-BR') : 'N/A'}`).join("\n") || "  Nenhuma ordem ativa."}

▸ PAINEL DE PARADAS / OEE:
- Máquinas com parada ATIVA agora (${paradasAtivas.length}): ${paradasAtivas.length === 0
  ? "✅ Nenhuma máquina parada."
  : "\n" + paradasAtivas.map(p => {
      const nomeMq = maquinas.find(mq => mq.id === p.maquinaId)?.nome || `MáquinaID:${p.maquinaId}`;
      const inicio = p.inicio ? new Date(p.inicio).toLocaleString('pt-BR') : 'N/A';
      return `  🔴 ${nomeMq} | Motivo: "${p.motivo}" | Parada desde: ${inicio}`;
    }).join("\n")}
- Histórico recente de paradas: ${todasParadas.filter(p => p.fim).slice(-5).map(p => {
    const nomeMq = maquinas.find(mq => mq.id === p.maquinaId)?.nome || `MáquinaID:${p.maquinaId}`;
    const inicio = p.inicio ? new Date(p.inicio).toLocaleDateString('pt-BR') : '?';
    const fim = p.fim ? new Date(p.fim).toLocaleDateString('pt-BR') : '?';
    return `${nomeMq}: "${p.motivo}" (${inicio}→${fim})`;
  }).join(" | ") || "Nenhuma."}

▸ ALERTAS DE URGÊNCIA:
- ⚠️ OPs ATRASADAS (${opsAtrasadas.length}): ${opsAtrasadas.length === 0 ? "Nenhuma OP atrasada." : "\n" + opsAtrasadas.map(o => `  OP:${o.op} | Cliente:${o.cliente} | Ref:${o.referencia} | Máquina:${maquinas.find(mq => mq.id === o.maquinaId)?.nome || '?'} | Entrega era: ${new Date(o.dataEntrega!).toLocaleDateString('pt-BR')}`).join("\n")}
- 🔔 OPs COM ENTREGA HOJE (${opsVencemHoje.length}): ${opsVencemHoje.length === 0 ? "Nenhuma." : opsVencemHoje.map(o => `OP:${o.op} (${maquinas.find(mq => mq.id === o.maquinaId)?.nome || '?'})`).join(", ")}

▸ DASHBOARD / METAS:
- Total de Metros (ativo + histórico): ${Math.round(totalMetros)}m
- OPs no sistema: ${OPsProgramadas} programadas | ${historicoConcluidas.length} concluídas
- Desempenho por Máquina (Planejado vs Realizado):
${maquinasDesempenho}

Após executar comandos, encerre com: **"⚙️ Execução Master Autônoma concluída."**`;
        let chatMessages: any[] = [
          { role: "system", content: systemPrompt },
          ...input.messages.map(m => {
            const safeMsg: any = { role: m.role };
            if (m.content !== undefined) safeMsg.content = m.content;
            if (m.name) safeMsg.name = m.name;
            if (m.tool_calls) safeMsg.tool_calls = m.tool_calls;
            if (m.tool_call_id) safeMsg.tool_call_id = m.tool_call_id;

            // Corrige tool sem tool_call_id
            if (safeMsg.role === 'tool' && !safeMsg.tool_call_id) {
              safeMsg.tool_call_id = safeMsg.name || "tool";
            }
            if (safeMsg.role === 'assistant' && !safeMsg.content && safeMsg.tool_calls) {
              safeMsg.content = null;
            }
            return safeMsg;
          }).filter(m => m.content !== undefined || m.tool_calls)
        ];

        try {
          let response = await invokeOpenAIChat(chatMessages, openAiTools, 1500);
          let message = response.choices[0].message;

          let newMessagesToReturn: any[] = [message];
          let cycle = 0;

          // Se a IA decidiu chamar ferramentas
          while (message.tool_calls && cycle < 4) {
            chatMessages.push(message);

            for (const toolCall of message.tool_calls) {
              const result = await executeToolCall(toolCall, ctx.user.id);

              const toolMessage = {
                role: "tool",
                tool_call_id: toolCall.id,
                name: toolCall.function.name,
                content: JSON.stringify(result)
              };

              chatMessages.push(toolMessage);
              newMessagesToReturn.push(toolMessage);
            }

            // Chama a API novamente com o resultado das ferramentas
            response = await invokeOpenAIChat(chatMessages, openAiTools, 1500);
            message = response.choices[0].message;

            newMessagesToReturn.push(message);
            cycle++;
          }

          return { success: true, newMessages: newMessagesToReturn };
        } catch (e: any) {
          console.error("Erro na API openAI na rota chat:", e.message);
          return { success: false, error: e.message };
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
