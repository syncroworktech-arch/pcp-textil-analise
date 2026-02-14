import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { 
  getOrdensPorUsuario, criarOrdem, atualizarOrdem, removerOrdem, 
  buscarOrdensSimilares, getMaquinasPorUsuario, criarMaquina, atualizarMaquina, removerMaquina,
  getProdutosPorUsuario, criarProduto, atualizarProduto, removerProduto, 
  getMontagensPorUsuario, criarMontagem, atualizarMontagem, removerMontagem, 
  getPrioridadesPorUsuario, criarPrioridade, atualizarPrioridade, removerPrioridade, 
  limparPrioridadesDoDia, salvarPlanilhaWord, listarPlanilhasWord,
  registrarDecisao, registrarEdicaoManual, buscarHistoricoDecisoes, buscarPadroesAlocacao,
  atualizarPadraoAlocacao, atualizarRegraCompatibilidade, 
  recalcularScoresAgrupamento, obterEstatisticasIA
} from "./db";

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
  }),

  ordens: router({
    listar: protectedProcedure.query(({ ctx }) =>
      getOrdensPorUsuario(ctx.user.id)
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
        status: z.enum(["EM PRODUÇÃO", "AGUARDANDO", "CONCLUÍDO", "CANCELADA"]).optional(),
        tipoProducao: z.enum(["REPOSICAO", "MONTAGEM"]).optional(),
        sequencia: z.number().optional(),
        observacoes: z.string().optional(),
        instrucoesProgramacao: z.string().optional(),
      }))
      .mutation(({ ctx, input }) => {
        // Converter strings de data para Date
        const dataConvertida: any = { ...input };
        if (input.dataEntrada) dataConvertida.dataEntrada = new Date(input.dataEntrada);
        if (input.dataSaida) dataConvertida.dataSaida = new Date(input.dataSaida);
        if (input.dataEntrega) dataConvertida.dataEntrega = new Date(input.dataEntrega);
        return criarOrdem({
          userId: ctx.user.id,
          ...dataConvertida,
        });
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
        status: z.enum(["EM PRODUÇÃO", "AGUARDANDO", "CONCLUÍDO", "CANCELADA"]).optional(),
        tipoProducao: z.enum(["REPOSICAO", "MONTAGEM"]).optional(),
        sequencia: z.number().optional(),
        observacoes: z.string().optional(),
        instrucoesProgramacao: z.string().optional(),
      }))
      .mutation(({ input }) => {
        const { id, ...data } = input;
        // Converter strings de data para Date
        const dataConvertida: any = { ...data };
        if (data.dataEntrada) dataConvertida.dataEntrada = new Date(data.dataEntrada);
        if (data.dataSaida) dataConvertida.dataSaida = new Date(data.dataSaida);
        if (data.dataEntrega) dataConvertida.dataEntrega = new Date(data.dataEntrega);
        return atualizarOrdem(id, dataConvertida);
      }),
    remover: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => removerOrdem(input.id)),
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
        return atualizarMontagem(id, data);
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
        status: z.enum(["urgente", "alta", "media", "normal"]).optional(),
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
          status: input.status || "normal",
          data: new Date(input.data),
        })
      ),
    atualizar: protectedProcedure
      .input(z.object({
        id: z.number(),
        tearId: z.number().optional(),
        referencia: z.string().optional(),
        cliente: z.string().optional(),
        cor: z.string().optional(),
        observacoes: z.string().optional(),
        ordem: z.number().optional(),
        status: z.enum(["urgente", "alta", "media", "normal"]).optional(),
        data: z.string().optional(),
      }))
      .mutation(({ input }) => atualizarPrioridade(input.id, input)),
    remover: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => removerPrioridade(input.id)),
    limparDia: protectedProcedure
      .mutation(({ ctx }) => limparPrioridadesDoDia(ctx.user.id)),
  }),

  planilhas: router({
    listar: protectedProcedure.query(({ ctx }) => listarPlanilhasWord(ctx.user.id)),
    listarRecentes: protectedProcedure.query(({ ctx }) => listarPlanilhasWord(ctx.user.id)),
    salvar: protectedProcedure
      .input(z.object({
        tipo: z.enum(["montagens", "relatorio", "prioridades"]),
        nomeArquivo: z.string(),
        urlArquivo: z.string(),
      }))
      .mutation(({ ctx, input }) =>
        salvarPlanilhaWord({
          userId: ctx.user.id,
          tipo: input.tipo,
          nomeArquivo: input.nomeArquivo,
          urlArquivo: input.urlArquivo,
        })
      ),
    salvarComUpload: protectedProcedure
      .input(z.object({
        tipo: z.enum(["montagens", "relatorio", "prioridades"]),
        nomeArquivo: z.string(),
        arquivoBase64: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        const { storagePut } = await import("./storage");
        
        const buffer = Buffer.from(input.arquivoBase64, 'base64');
        
        const chaveArquivo = `planilhas/${ctx.user.id}/${Date.now()}-${input.nomeArquivo}`;
        const { url } = await storagePut(chaveArquivo, buffer, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        
        await salvarPlanilhaWord({
          userId: ctx.user.id,
          tipo: input.tipo,
          nomeArquivo: input.nomeArquivo,
          urlArquivo: url,
        });
        
        return { success: true, url };
      }),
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
});

export type AppRouter = typeof appRouter;
