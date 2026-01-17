import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { getOrdensPorUsuario, criarOrdem, atualizarOrdem, removerOrdem, buscarOrdensSimilares, getMaquinasPorUsuario, criarMaquina, getProdutosPorUsuario, criarProduto, atualizarProduto, removerProduto, getMontagensPorUsuario, criarMontagem, atualizarMontagem, removerMontagem, getPrioridadesPorUsuario, criarPrioridade, atualizarPrioridade, removerPrioridade, limparPrioridadesDoDia, salvarPlanilhaWord, listarPlanilhasWord } from "./db";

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
        dataEntrada: z.date().optional(),
        dataSaida: z.date().optional(),
        dataEntrega: z.date().optional(),
        status: z.enum(["EM PRODUÇÃO", "AGUARDANDO", "CONCLUÍDO", "CANCELADA"]).optional(),
        tipoProducao: z.enum(["REPOSICAO", "MONTAGEM"]).optional(),
        sequencia: z.number().optional(),
        observacoes: z.string().optional(),
      }))
      .mutation(({ ctx, input }) =>
        criarOrdem({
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
        bocasUtilizadas: z.number().optional(),
        cliente: z.string().optional(),
        referencia: z.string().optional(),
        largura: z.string().optional(),
        cor: z.string().optional(),
        corBorracha: z.string().optional(),
        metros: z.number().optional(),
        metrosPorHora: z.number().optional(),
        dataEntrada: z.date().optional(),
        dataSaida: z.date().optional(),
        dataEntrega: z.date().optional(),
        status: z.enum(["EM PRODUÇÃO", "AGUARDANDO", "CONCLUÍDO", "CANCELADA"]).optional(),
        tipoProducao: z.enum(["REPOSICAO", "MONTAGEM"]).optional(),
        sequencia: z.number().optional(),
        observacoes: z.string().optional(),
      }))
      .mutation(({ input }) => {
        const { id, ...data } = input;
        return atualizarOrdem(id, data);
      }),
    remover: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(({ input }) => removerOrdem(input.id)),
    // Buscar ordens similares para agrupamento inteligente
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
      }))
      .mutation(({ ctx, input }) =>
        criarMaquina({
          userId: ctx.user.id,
          ...input,
        })
      ),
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
        ordem: z.number().optional(),
        status: z.enum(["urgente", "alta", "media", "normal"]).optional(),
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
        arquivoBase64: z.string(), // Blob convertido para base64
      }))
      .mutation(async ({ ctx, input }) => {
        const { storagePut } = await import("./storage");
        
        // Converter base64 de volta para buffer
        const buffer = Buffer.from(input.arquivoBase64, 'base64');
        
        // Upload para S3
        const chaveArquivo = `planilhas/${ctx.user.id}/${Date.now()}-${input.nomeArquivo}`;
        const { url } = await storagePut(chaveArquivo, buffer, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        
        // Salvar no banco
        await salvarPlanilhaWord({
          userId: ctx.user.id,
          tipo: input.tipo,
          nomeArquivo: input.nomeArquivo,
          urlArquivo: url,
        });
        
        return { success: true, url };
      }),
  }),
});

export type AppRouter = typeof appRouter;
