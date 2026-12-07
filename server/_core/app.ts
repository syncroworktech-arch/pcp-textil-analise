import express, { type Express, type Request } from "express";
import { rateLimit } from "express-rate-limit";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { appRouter } from "../routers";
import { createContext } from "./context";

/**
 * Monta o app Express só com a API (sem servir arquivos e sem abrir porta).
 * Usado pelo servidor local (server/_core/index.ts) e pela função da Vercel
 * (server/vercel.ts).
 */
export function createApp(): Express {
  const app = express();

  // Atrás de 1 proxy (Vercel/CDN): req.protocol e req.ip passam a refletir o
  // cliente real. Usar o número 1 (e não `true`) mantém o limite de tentativas
  // de login confiável.
  app.set("trust proxy", 1);

  // Cabeçalhos de segurança em todas as respostas da API
  app.disable("x-powered-by");
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Cache-Control", "no-store");
    next();
  });

  // Tamanho máximo do corpo: cabe um arquivo de 4 MB em base64, e nada muito além disso
  app.use(express.json({ limit: "8mb" }));
  app.use(express.urlencoded({ limit: "8mb", extended: true }));

  /**
   * Limite de uso por IP para certas rotas da API.
   * O tRPC permite juntar várias chamadas numa só (/api/trpc/a,b,c); por isso a
   * conferência olha TODAS as rotas do endereço, e não só o começo dele. Assim
   * não dá para escapar do limite juntando a chamada com outra.
   */
  const chamadasDe = (req: Request): string[] => {
    try {
      return decodeURIComponent(req.path.replace(/^\//, "")).split(",");
    } catch {
      return [];
    }
  };

  const limitar = (rotas: string[], windowMs: number, max: number, message: string) =>
    app.use(
      "/api/trpc",
      rateLimit({
        windowMs,
        max,
        message,
        standardHeaders: true,
        legacyHeaders: false,
        skip: (req: Request) => !chamadasDe(req).some(c => rotas.includes(c)),
      })
    );

  // Login, cadastro e troca de senha nunca podem vir juntos com outras chamadas
  // na mesma requisição: isso permitiria várias tentativas de senha contando
  // como uma só no limite abaixo.
  app.use("/api/trpc", (req, res, next) => {
    const chamadas = chamadasDe(req);
    if (chamadas.length > 1 && chamadas.some(c => c.startsWith("auth.") && c !== "auth.me")) {
      res.status(400).json({ error: "Requisição inválida." });
      return;
    }
    next();
  });

  // Login: no máximo 5 tentativas a cada 15 minutos (contra adivinhação de senha)
  limitar(["auth.login"], 15 * 60 * 1000, 5, "Muitas tentativas de login, tente novamente mais tarde.");

  // Criação de conta e troca de senha
  limitar(["auth.register", "auth.updatePassword"], 60 * 60 * 1000, 10, "Muitas tentativas. Tente novamente mais tarde.");

  // Rotas que chamam a IA (serviço pago): limita o uso para um erro de tela ou
  // um abuso não gerar custo sem controle.
  limitar(["ai.lerOrdem", "ai.lerFichaTecnica"], 10 * 60 * 1000, 30, "Muitas leituras em pouco tempo. Aguarde alguns minutos e tente de novo.");
  limitar(["ai.chat", "ai.analisar"], 10 * 60 * 1000, 60, "Muitas mensagens em pouco tempo. Aguarde alguns minutos e tente de novo.");

  // Login apenas por e-mail e senha (auth.login / auth.register via tRPC).
  // As rotas de login com Google (./oauth.ts) estão desligadas.

  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );

  return app;
}
