import express, { type Express } from "express";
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

  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Add rate limiting for login to prevent brute force
  app.use(
    "/api/trpc/auth.login",
    rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 5, // Limit each IP to 5 requests per windowMs
      message: "Muitas tentativas de login, tente novamente mais tarde.",
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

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
