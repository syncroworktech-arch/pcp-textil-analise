// Entrada da função serverless na Vercel: só a API (/api/*).
// As telas são servidas como arquivos estáticos pela própria Vercel.
// O bundle é gerado por scripts/build-vercel.mjs.
import { createApp } from "./_core/app";

const app = createApp();

export default app;
