# Deploy do PCP OS na Vercel

O projeto já está preparado. O build gera `.vercel/output` (telas estáticas + uma
função serverless com a API) pelo comando `node scripts/build-vercel.mjs`, que o
`vercel.json` já aponta.

## 1. Importar o repositório

Na Vercel: **Add New → Project** e escolha o repositório do GitHub. Não precisa
mudar Framework, Build Command nem Output Directory: o `vercel.json` cuida disso.

## 2. Variáveis de ambiente (Settings → Environment Variables)

| Variável | Valor |
| --- | --- |
| `DATABASE_URL` | URL do **pooler** do Supabase (veja abaixo). **Não** use a do `.env` local. |
| `JWT_SECRET` | O mesmo do `.env` local (ou um novo, longo e aleatório). Precisa ter pelo menos 32 caracteres: sem isso o sistema recusa funcionar em produção. |
| `VITE_APP_ID` | O mesmo do `.env` local. Sem ele o login não mantém a sessão. |
| `OPENAI_API_KEY` | A chave da OpenAI usada pelo copiloto de IA e pela leitura de ordens por arquivo ou foto. |
| `OPENAI_VISION_MODEL` | Opcional. Modelo que lê as ordens (padrão: `gpt-4o`). |
| `OPENAI_CHAT_MODEL` | Opcional. Modelo do assistente PCP OS (padrão: `gpt-4o`). |
| `CADASTRO_ABERTO` | Opcional. Só defina como `true` se quiser que qualquer pessoa crie conta em `/register`. Sem ela, o cadastro fica fechado em produção. |

`NODE_ENV` e `PORT` não precisam ser definidos. As variáveis `GOOGLE_*` não são
mais usadas (o login é só por e-mail e senha).

### DATABASE_URL na Vercel

A URL direta (`db.<projeto>.supabase.co:5432`) só responde por IPv6, e as funções
da Vercel não têm IPv6. Use o pooler em modo transação:

```
postgresql://postgres.vuqqbytiredgfvyruiyq:SENHA_DO_BANCO@aws-1-sa-east-1.pooler.supabase.com:6543/postgres
```

A senha é a mesma da URL do `.env` local. Esse endereço foi testado em 05/12/2026.

## 3. Deploy

Cada `git push` na branch principal publica uma nova versão.

## Observações

- A função roda em São Paulo (`gru1`), mesma região do banco.
- Limite da Vercel: cada requisição pode ter no máximo ~4,5 MB (afeta envio de
  imagens grandes no perfil da empresa).
- O plano gratuito do Supabase pausa o banco após um período sem uso.
- O cadastro de novas contas (`/register`) fica **fechado** em produção. Para abrir, defina `CADASTRO_ABERTO=true` na Vercel e publique de novo.
- Marque as variáveis `DATABASE_URL`, `JWT_SECRET` e `OPENAI_API_KEY` como **Sensitive** na Vercel.
- Na OpenAI, defina um limite mensal de gasto para a chave (Settings → Limits).

## Testar o build localmente

```
node scripts/build-vercel.mjs
```

## Segurança (revisão de 07/12/2026)

- Toda a API exige login, menos entrar, sair e a checagem de sessão.
- Cada usuário só lê e altera os próprios dados.
- O banco no Supabase está com RLS ligado em todas as tabelas e sem políticas: a
  API pública do Supabase não devolve nada. Só o servidor acessa o banco.
- As chaves (banco, sessão, OpenAI) ficam só no servidor; nenhuma vai para o navegador.
- Limites por IP: 5 tentativas de login a cada 15 min; 30 leituras de arquivo e 60
  mensagens ao assistente a cada 10 min. Na Vercel esse limite vale por instância
  da função, então é uma proteção básica, não absoluta.
- O usuário de desenvolvimento (sem login) nunca é usado na Vercel.
