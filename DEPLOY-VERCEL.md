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
| `JWT_SECRET` | O mesmo do `.env` local (ou um novo, longo e aleatório). |
| `VITE_APP_ID` | O mesmo do `.env` local. Sem ele o login não mantém a sessão. |
| `OPENAI_API_KEY` | A chave da OpenAI usada pelo copiloto de IA. |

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
- A tela `/register` está aberta: qualquer pessoa com o link consegue criar conta.

## Testar o build localmente

```
node scripts/build-vercel.mjs
```
