// Build para a Vercel (Build Output API v3).
// Gera .vercel/output com:
//   static/                -> telas (build do Vite)
//   functions/api.func/    -> API Express + tRPC em um único arquivo
//   config.json            -> rotas: /api/* vai para a função, o resto para as telas
import { build as viteBuild } from "vite";
import { build as esbuild } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, ".vercel", "output");
const staticDir = path.join(out, "static");
const funcDir = path.join(out, "functions", "api.func");

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(funcDir, { recursive: true });

// 1) Telas
await viteBuild({
  root: path.join(root, "client"),
  configFile: path.join(root, "vite.config.ts"),
  build: { outDir: staticDir, emptyOutDir: true },
});

// 2) API em um arquivo só (CommonJS, com todas as dependências dentro)
await esbuild({
  entryPoints: [path.join(root, "server", "vercel.ts")],
  outfile: path.join(funcDir, "index.js"),
  bundle: true,
  platform: "node",
  target: "node22",
  format: "cjs",
  tsconfig: path.join(root, "tsconfig.json"),
  logLevel: "info",
});

// O package.json da raiz é "type": "module"; a função é CommonJS.
fs.writeFileSync(
  path.join(funcDir, "package.json"),
  JSON.stringify({ type: "commonjs" }, null, 2)
);

fs.writeFileSync(
  path.join(funcDir, ".vc-config.json"),
  JSON.stringify(
    {
      runtime: "nodejs22.x",
      handler: "index.js",
      launcherType: "Nodejs",
      shouldAddHelpers: false,
      maxDuration: 60,
      // São Paulo, mesma região do banco no Supabase (sa-east-1)
      regions: ["gru1"],
    },
    null,
    2
  )
);

// 3) Rotas
fs.writeFileSync(
  path.join(out, "config.json"),
  JSON.stringify(
    {
      version: 3,
      routes: [
        // Cabeçalhos de segurança em todas as páginas
        {
          src: "^/(.*)$",
          headers: {
            "x-content-type-options": "nosniff",
            "x-frame-options": "DENY",
            "referrer-policy": "strict-origin-when-cross-origin",
            "permissions-policy": "camera=(self), microphone=(self), geolocation=()",
            "strict-transport-security": "max-age=63072000; includeSubDomains",
          },
          continue: true,
        },
        { src: "^/api(/.*)?$", dest: "/api" },
        {
          src: "^/assets/(.*)$",
          headers: { "cache-control": "public, max-age=31536000, immutable" },
          continue: true,
        },
        { handle: "filesystem" },
        // Rotas das telas (/app, /login, ...) caem no index.html
        { src: "^/(.*)$", dest: "/index.html" },
      ],
    },
    null,
    2
  )
);

console.log("\nBuild para a Vercel pronto em .vercel/output");
