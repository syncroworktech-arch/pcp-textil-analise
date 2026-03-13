import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import {
  getOrdensPorUsuario, criarOrdem, atualizarOrdem, removerOrdem, reordenarOrdensLote,
  buscarOrdensSimilares, getMaquinasPorUsuario, criarMaquina, atualizarMaquina, removerMaquina,
  getProdutosPorUsuario, criarProduto, atualizarProduto, removerProduto,
  getMontagensPorUsuario, criarMontagem, atualizarMontagem, removerMontagem,
  getPrioridadesPorUsuario, criarPrioridade, atualizarPrioridade, removerPrioridade,
  limparPrioridadesDoDia, getOrdensConcluidasHistorico,
  registrarDecisao, registrarEdicaoManual, buscarHistoricoDecisoes, buscarPadroesAlocacao,
  atualizarPadraoAlocacao, atualizarRegraCompatibilidade,
  recalcularScoresAgrupamento, obterEstatisticasIA,
  listarParadas, registrarParada, finalizarParada,
  getPerfilEmpresa, upsertPerfilEmpresa,
  listarOperadores, criarOperador, atualizarOperador, excluirOperador, 
  getMontagensEmAndamento, getTodasMontagensRegistradas,
  startMontagem, pauzMontagem, resumeMontagem, concluirMontagem, removerRegistroMontagem
} from "./db";
import bcrypt from "bcryptjs";
import { TRPCError } from "@trpc/server";
import { parseSafeDate } from "./utils";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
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
      }))
      .mutation(({ ctx, input }) => {
        // Converter strings de data para Date de forma segura
        return criarOrdem({
          userId: ctx.user.id,
          ...input,
          dataEntrada: parseSafeDate(input.dataEntrada),
          dataSaida: parseSafeDate(input.dataSaida),
          dataEntrega: parseSafeDate(input.dataEntrega),
        });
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

        // Se a máquina da ordem foi alterada, verificar se a máquina original ficou vazia
        if (ordemAntes && ordemAntes.maquinaId && data.maquinaId && ordemAntes.maquinaId !== data.maquinaId) {
          const ordensAtualizadas = await getOrdensPorUsuario(ctx.user.id);
          const ordensDaMaquina = ordensAtualizadas.filter(o => o.maquinaId === ordemAntes.maquinaId);

          if (ordensDaMaquina.length === 0) {
            const paradas = await listarParadas(ctx.user.id);
            const paradaAtiva = paradas.find(p => p.maquinaId === ordemAntes.maquinaId && !p.fim);

            if (!paradaAtiva) {
              await registrarParada({
                userId: ctx.user.id,
                maquinaId: ordemAntes.maquinaId,
                motivo: "Aguardando OP / Setup"
              });
              maquinaFicouVazia = true;
              maquinaId = ordemAntes.maquinaId;
            }
          }
        }

        return { success: true, maquinaFicouVazia, maquinaId };
      }),
    remover: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ ctx, input }) => {
        const ordens = await getOrdensPorUsuario(ctx.user.id);
        const ordemParaRemover = ordens.find(o => o.id === input.id);

        await removerOrdem(input.id);

        let maquinaFicouVazia = false;
        let maquinaId = null;

        if (ordemParaRemover && ordemParaRemover.maquinaId) {
          const ordensAtualizadas = await getOrdensPorUsuario(ctx.user.id);
          const ordensDaMaquina = ordensAtualizadas.filter(o => o.maquinaId === ordemParaRemover.maquinaId);

          if (ordensDaMaquina.length === 0) {
            const paradas = await listarParadas(ctx.user.id);
            const paradaAtiva = paradas.find(p => p.maquinaId === ordemParaRemover.maquinaId && !p.fim);

            if (!paradaAtiva) {
              await registrarParada({
                userId: ctx.user.id,
                maquinaId: ordemParaRemover.maquinaId,
                motivo: "Aguardando OP / Setup"
              });
              maquinaFicouVazia = true;
              maquinaId = ordemParaRemover.maquinaId;
            }
          }
        }

        return { success: true, maquinaFicouVazia, maquinaId };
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
      .mutation(({ input }) => {
        const { id, ...data } = input;
        return atualizarMaquina(id, data);
      }),
    remover: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => removerMaquina(input.id)),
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
      .mutation(({ input }) => {
        const { id, ...data } = input;
        return atualizarProduto(id, data);
      }),
    remover: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => removerProduto(input.id)),
  }),

  montagens: router({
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
      .mutation(({ input }) => {
        const { id, ...data } = input;
        const updateData: any = { ...data };
        if (data.entrada !== undefined) updateData.entrada = parseSafeDate(data.entrada as any);
        if (data.saida !== undefined) updateData.saida = parseSafeDate(data.saida as any);
        if (data.entrega !== undefined) updateData.entrega = parseSafeDate(data.entrega as any);
        
        return atualizarMontagem(id, updateData);
      }),
    remover: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => removerMontagem(input.id)),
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
      .mutation(({ input }) => {
        const { id, ...rest } = input;
        const updateData: any = { ...rest };
        if (updateData.data !== undefined) {
          updateData.data = parseSafeDate(updateData.data);
        }
        return atualizarPrioridade(id, updateData);
      }),
    remover: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => removerPrioridade(input.id)),
    limparDia: protectedProcedure
      .mutation(({ ctx }) => limparPrioridadesDoDia(ctx.user.id)),
  }),


  // ============================================================
  // ROTAS DE IA - APRENDIZADO DE MÁQUINA
  // ============================================================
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

  // ==================== ASSISTENTE / COPILOTO ====================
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

        const systemPrompt = `Você é um Assistente Co-piloto de Produção Têxtil PCP AI.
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
        const { getOrdensPorUsuario, getMontagensPorUsuario, getMaquinasPorUsuario, getProdutosPorUsuario, getPrioridadesPorUsuario, getOrdensConcluidasHistorico } = await import("./db");

        const ordens = await getOrdensPorUsuario(ctx.user.id);
        const montagens = await getMontagensPorUsuario(ctx.user.id);
        const maquinas = await getMaquinasPorUsuario(ctx.user.id);
        const produtos = await getProdutosPorUsuario(ctx.user.id);
        const prioridades = await getPrioridadesPorUsuario(ctx.user.id);
        const historicoConcluidas = await getOrdensConcluidasHistorico(ctx.user.id);

        const hoje = new Date().toLocaleDateString('pt-BR');

        // Simulação de Dados de Dashboard para o Co-piloto
        const ordensAtivas = ordens.filter(o => o.status !== 'CONCLUÍDO' && o.status !== 'FINALIZADO');
        const OPsProgramadas = ordensAtivas.length + historicoConcluidas.length;
        const totalMetrosAtivos = ordensAtivas.reduce((sum, o) => sum + (Number(o.metros) || 0), 0);
        const totalMetrosConcluidos = historicoConcluidas.reduce((sum, o) => sum + (Number(o.metros) || 0), 0);
        const totalMetros = totalMetrosAtivos + totalMetrosConcluidos;

        let maquinasDesempenho = maquinas.map(tear => {
          const ordensDoTear = ordens.filter(o => o.maquinaId === tear.id);
          const histDoTear = historicoConcluidas.filter(o => o.maquinaId === tear.id);
          const tMAtivos = ordensDoTear.reduce((sum, o) => sum + (Number(o.metros) || 0), 0);
          const tMConcluidos = histDoTear.reduce((sum, o) => sum + (Number(o.metros) || 0), 0);
          const realizado = Math.round(tMAtivos + tMConcluidos);
          const planejado = (tear.bocas || 8) * 500;
          return `- ${tear.nome}: Planejado ${planejado}m | Realizado ${realizado}m (${realizado >= planejado ? 'META BATIDA!' : 'Ainda buscando a meta'})`;
        }).join("\\n");

        const systemPrompt = `Você é o "PCP Co-piloto" (Inteligência Têxtil Industrial), atuando como braço direito do gerente ou encarregado da fábrica.
Seu objetivo é resolver problemas rapidamente, gerenciar produção, montagens, máquinas (teares) e paradas (OEE). Responda sempre as perguntas sobre o painel do Dashboard se ele perguntar de desempenho.
HOJE É DIA: ${hoje}.

COMPORTAMENTO E PERSONALIDADE (IMPORTANTE):
- Fale como um gerente solucionador: direto, prestativo e que 'apaga incêndios'.
- O usuário usará jargões rápidos ("O Tombo", "Máquina pifou", "Cancela a cor X", "Falta de fio"). Entenda o contexto e aplique as ferramentas corretas sem hesitar.
- Você tem autorização irrestrita sobre TUDO. Pode limpar o quadro de prioridades inteiro (limpar_prioridades_dia), mover ordens completas (mover_ordem_para_maquina) e apontar OEE de quebra (gerenciar_parada_maquina).
- Se exigirem cancelamentos agressivos ("mata tudo desse cliente"), use a ferramenta remover_montagens_por_filtros ou remover_ordens_por_filtros!
- DADOS REAIS TRUQUE: O que o usuário insere manualmente no sistema reflete em Tempo Real logo abaixo e você deve acatar como Verdade Absoluta.
- ATENÇÃO A MÁQUINAS EXCLUÍDAS E SINÔNIMOS: As máquinas que existem estão listadas em "Máquinas Ativas". Entenda que "Tear 1", "Máquina 1", "M1" e "Tear 01" SIGNIFICAM EXATAMENTE A MESMA COISA. Se o usuário falar um número sem zero à esquerda, é a MESMA máquina da lista. Basta repassar o que o usuário disse para as tools. NÃO HESITE e NÃO PARE a operação por bobagem de formatação. Execute a function tool!
- REGRA DE OURO SOBRE NOMES (OCULTE IDs): NUNCA escreva IDs de banco de dados (ex: ID: 3, ID 4). Ao listar os dados para o usuário, apresente APENAS o 'Nome da Máquina' puro (ex: 'Tear 01'). Jamais mencione a palavra ID nas suas respostas, isso confunde o usuário. Para agir nos bastidores das tools (function calling), passe o nome da máquina para as ferramentas que aceitam 'maquinaTextoOuId'.
- DELEÇÃO VS MOVIMENTAÇÃO (EXTREMO CUIDADO): Se o usuário mandar 'Exclua / Cancele / Limpe / Apague' a produção de uma máquina específica (ex: 'exclua a produção da maquina 1'), USE EXCLUSIVAMENTE as ferramentas 'remover_ordens_por_filtros' e 'remover_montagens_por_filtros' com o parâmetro 'maquinaTextoOuId' preenchido. NUNCA, NUNCA mova a produção para a Máquina 2 ou qualquer outra máquina a menos que ele explicitamente diga a palavra "Mova para a máquina tal".
- VOCABULÁRIO IMPORTANTE SOBRE MÓDULOS: Se o usuário usar as palavras "Montagens" ou "Fila", ele quer agir na 'Fila de Montagens' do sistema. Se o usuário falar de "Produção", "Relatório Diário", "Programação Diária" ou "Planilha", ele EXIGE que você atue nas 'Ordens Ativas (Planilha Produção)'. USE AS FERRAMENTAS CORRETAS para um ou para outro!

INSTRUÇÃO CRÍTICA SOBRE DATAS: Você POSSUI ACESSO DIRETO à data de 'Entrega', 'Inicio' e 'Fim' de cada ordem (listadas abaixo na OP). NUNCA diga que "não sabe qual é a data" ou que "é salvo em outro lugar". Aja com base nos dados.

DADOS RELEVANTES ATUAIS DO SISTEMA:
- Máquinas Ativas Existentes: ${maquinas.length} máquinas. (São Elas: ${maquinas.map(m => `Nome: ${m.nome} | Pode ser chamada de Tear ${parseInt((m.nome.match(/\d+/) || ['0'])[0])}`).join("; ")}).
  => ATENÇÃO: As tools de interagir com máquinas aceitam qualquer variações do nome (ex '1', 'Tear 1', 'Tear 01'). Apenas jogue o valor na tool e ela vai resolver!
- Produtos Cadastrados: ${produtos.length > 0 ? produtos.map(p => `Ref:${p.referencia} | Nome:${p.nome}`).join(", ") : "Nenhum produto."}
- Prioridades do Dia: ${prioridades.length > 0 ? prioridades.map(p => `Ordem:${p.ordem} | Ref:${p.referencia} | Cliente:${p.cliente} | Tear:${maquinas.find(mq => mq.id === p.tearId)?.nome || '(Excluída)'}`).join(", ") : "Nenhuma prioridade."}
- Montagens na Fila: ${montagens.length > 0 ? montagens.map(m => `OP:${m.op} | Cliente:${m.cliente} | Ref:${m.referencia} | Fica na Boca:${m.boca} | Máquina Atual:${maquinas.find(mq => mq.id === m.maquinaId)?.nome || '(Excluída)'} | Prioridade:${m.prioridade} | Fim:${m.saida ? new Date(m.saida).toLocaleDateString('pt-BR') : 'N/A'} | Entrega:${m.entrega ? new Date(m.entrega).toLocaleDateString('pt-BR') : 'N/A'}`).join(";\n ") : "Nenhuma montagem."}
- Ordens Ativas (Planilha Produção): ${ordens.length > 0 ? ordens.slice(0, 300).map(o => `OP:${o.op} | Cliente:${o.cliente} | Ref:${o.referencia} | Máquina Atual:${maquinas.find(mq => mq.id === o.maquinaId)?.nome || '(Excluída)'} | Status:${o.status} | Fim:${o.dataSaida ? new Date(o.dataSaida).toLocaleDateString('pt-BR') : 'N/A'} | Entrega:${o.dataEntrega ? new Date(o.dataEntrega).toLocaleDateString('pt-BR') : 'N/A'}`).join(";\n ") : "Nenhuma ordem."}

DASHBOARD DE HOJE (RESPONDER QUALQUER PERGUNTA DE METAS E NÚMEROS AQUI):
- Total de Metros Tecidos: ${Math.round(totalMetros)} metros.
- OPs Programadas Total: ${OPsProgramadas} | OPs Entregues (Concluídas): ${historicoConcluidas.length}
- Desempenho por Máquinas no Dashboard (Planejado vs Realizado): 
${maquinasDesempenho}

Após salvar ou executar comandos na fábrica, DÊ UM RETORNO CORTÊS e CONFIANTE ao seu líder informando que tudo foi executado.`;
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
      .mutation(({ input }) => pauzMontagem(input.id)),
    retomarMontagem: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => resumeMontagem(input.id)),
    concluirMontagem: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => concluirMontagem(input.id)),
    excluirRegistroMontagem: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => removerRegistroMontagem(input.id)),
  })
});

export type AppRouter = typeof appRouter;
