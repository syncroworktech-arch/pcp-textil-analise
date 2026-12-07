import { consertarAcentos } from "./leituraFicha";
/**
 * LEITURA DE ORDEM DE PRODUÇÃO POR ARQUIVO OU FOTO
 *
 * O usuário envia um PDF, uma imagem ou uma foto tirada no celular. Um modelo
 * de visão da OpenAI lê o documento e devolve os campos; depois este arquivo
 * CONFERE o que veio (datas, números, referência no cadastro) antes de a tela
 * preencher qualquer coisa. Regras de segurança:
 *
 * - O modelo é instruído a NÃO inventar: o que não está legível volta vazio.
 * - Nada é lançado sozinho: a tela preenche, analisa e o PCP confirma.
 * - Tudo o que é duvidoso vira aviso para o PCP conferir.
 */

export interface ProdutoDoCadastro {
  referencia: string;
  nome?: string | null;
  largura?: string | number | null;
  cor?: string | null;
  corBorracha?: string | null;
}

export interface ItemLido {
  op: string | null;
  cliente: string | null;
  referencia: string | null;
  /** true quando a referência lida existe no cadastro de produtos. */
  referenciaCadastrada: boolean;
  /** Milímetros. */
  largura: number | null;
  cor: string | null;
  corBorracha: string | null;
  metros: number | null;
  /** YYYY-MM-DD */
  dataEntrada: string | null;
  /** YYYY-MM-DD */
  dataEntrega: string | null;
  observacoes: string | null;
  /** Campos obrigatórios que não foram encontrados no documento. */
  camposFaltando: string[];
  /** Pontos para o PCP conferir antes de confirmar. */
  avisos: string[];
}

export interface ResultadoDaLeitura {
  /** false quando o arquivo não parece uma ordem de produção ou está ilegível. */
  legivel: boolean;
  motivoIlegivel: string | null;
  itens: ItemLido[];
}

export const TIPOS_ACEITOS = ["image/jpeg", "image/png", "image/webp", "application/pdf"] as const;
export type TipoAceito = (typeof TIPOS_ACEITOS)[number];

/** ~4 MB de arquivo (em base64 fica ~5,4 milhões de caracteres). */
export const TAMANHO_MAXIMO_BASE64 = 5_600_000;

const CAMPOS_OBRIGATORIOS: [keyof ItemLido, string][] = [
  ["op", "OP"],
  ["cliente", "Cliente"],
  ["referencia", "Referência"],
  ["largura", "Largura"],
  ["cor", "Cor"],
  ["metros", "Quantidade (metros)"],
  ["dataEntrega", "Data de entrega"],
];

// ---------- Esquema que o modelo é obrigado a seguir ----------
const texto = { type: ["string", "null"] };
const numero = { type: ["number", "null"] };

export const ESQUEMA_DA_LEITURA = {
  name: "leitura_ordem_producao",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["legivel", "motivoIlegivel", "itens"],
    properties: {
      legivel: { type: "boolean", description: "false se o arquivo não é uma ordem de produção ou não dá para ler" },
      motivoIlegivel: texto,
      itens: {
        type: "array",
        description: "Um item por linha de produto da ordem (referência + cor + largura + quantidade)",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["op", "cliente", "referencia", "largura", "cor", "corBorracha", "metros", "dataEntrada", "dataEntrega", "observacoes", "camposDuvidosos"],
          properties: {
            op: { ...texto, description: "Número da ordem de produção, exatamente como está escrito" },
            cliente: texto,
            referencia: { ...texto, description: "Código/referência do produto (ex.: EL389)" },
            largura: { ...numero, description: "Largura em MILÍMETROS (converta cm para mm)" },
            cor: texto,
            corBorracha: { ...texto, description: "Cor da borracha/elastano, se o documento informar" },
            metros: { ...numero, description: "Quantidade em METROS, como número (1.200 m = 1200)" },
            dataEntrada: { ...texto, description: "Data de entrada/emissão/início no formato AAAA-MM-DD" },
            dataEntrega: { ...texto, description: "Data de entrega/prazo no formato AAAA-MM-DD" },
            observacoes: texto,
            camposDuvidosos: {
              type: "array",
              items: { type: "string" },
              description: "Nomes dos campos acima em que a leitura ficou incerta (rasura, borrado, letra ruim)",
            },
          },
        },
      },
    },
  },
} as const;

export function montarInstrucoes(produtos: ProdutoDoCadastro[], hoje: string): string {
  const cadastro = produtos.length > 0
    ? produtos.slice(0, 300).map(p => `- ${p.referencia}${p.nome ? ` (${p.nome})` : ""}${p.largura ? `, ${p.largura} mm` : ""}${p.cor ? `, ${p.cor}` : ""}`).join("\n")
    : "(nenhum produto cadastrado)";

  return `Você lê ordens de produção (OP) de uma fábrica têxtil de elásticos e fitas e devolve os dados em JSON.

REGRAS:
0. Escreva as letras acentuadas diretamente no texto (á, ç, ã, é). Nunca use códigos de escape unicode.
1. Copie apenas o que está ESCRITO no documento. Nunca invente, deduza ou complete. Campo que não aparece ou não dá para ler = null.
2. Se o arquivo não for uma ordem de produção, ou estiver ilegível, devolva legivel=false, explique em motivoIlegivel e deixe itens vazio.
3. Datas no Brasil são DIA/MÊS/ANO. Devolva em AAAA-MM-DD. Ano com 2 dígitos é 20xx. Se a data não tiver ano, use o ano de ${hoje.slice(0, 4)}. Hoje é ${hoje}.
4. Números no Brasil usam ponto para milhar e vírgula para decimal: "1.200" = 1200; "1.200,50" = 1200.5.
5. Quantidade deve estar em METROS. Se o documento der em outra unidade (kg, peças, rolos), devolva metros=null e explique em observacoes.
6. Largura em MILÍMETROS. "3 cm" = 30. "30mm" = 30.
7. Se a ordem tiver várias linhas de produto (referências, cores ou larguras diferentes), devolva um item para cada linha, repetindo OP, cliente e datas.
8. Se algum campo estiver rasurado, borrado ou com letra difícil, preencha com a melhor leitura e coloque o nome do campo em camposDuvidosos.
9. A "referencia" deve ser o código do produto. Use a lista do cadastro abaixo só para conferir a grafia de um código que você leu: se o que está escrito corresponde claramente a um código da lista, devolva igual à lista. Não troque por um código parecido se houver dúvida.

PRODUTOS CADASTRADOS:
${cadastro}`;
}

// ---------- Conferência do que o modelo devolveu ----------
const limparTexto = (v: unknown): string | null => {
  if (typeof v !== "string") return null;
  // Tira caracteres de controle que o modelo às vezes devolve e limita o tamanho
  const t = v.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 500);
  return t.length > 0 ? t : null;
};

const limparNumero = (v: unknown): number | null => {
  if (typeof v === "number" && Number.isFinite(v) && v > 0) return v;
  if (typeof v === "string") {
    // Aceita "1.200,5" e "1200.5"
    const s = v.trim().replace(/[^\d.,]/g, "");
    if (!s) return null;
    const normalizado = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
    const n = parseFloat(normalizado);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  return null;
};

export const limparData = (v: unknown): string | null => {
  if (typeof v !== "string") return null;
  const m = v.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  // Rejeita datas que não existem (31/02) e anos absurdos
  if (data.getUTCFullYear() !== ano || data.getUTCMonth() !== mes - 1 || data.getUTCDate() !== dia) return null;
  if (ano < 2020 || ano > 2100) return null;
  return v.trim();
};

const semPontuacao = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
const dataBr = (iso: string) => iso.split("-").reverse().join("/");

const NOMES_DOS_CAMPOS: Record<string, string> = {
  op: "OP", cliente: "cliente", referencia: "referência", largura: "largura", cor: "cor",
  corBorracha: "cor da borracha", metros: "quantidade", dataEntrada: "data de entrada", dataEntrega: "data de entrega",
};

export function conferirLeitura(bruto: any, produtos: ProdutoDoCadastro[], hoje: string): ResultadoDaLeitura {
  if (!bruto || typeof bruto !== "object") {
    return { legivel: false, motivoIlegivel: "A leitura não devolveu dados.", itens: [] };
  }
  const itensBrutos: any[] = Array.isArray(bruto.itens) ? bruto.itens : [];
  if (bruto.legivel === false || itensBrutos.length === 0) {
    return {
      legivel: false,
      // Mensagem fixa: o texto livre do modelo não é confiável para mostrar na tela
      motivoIlegivel: "Este arquivo não parece ser uma ordem de produção, ou não deu para ler. Tente uma foto mais nítida, de frente e bem iluminada.",
      itens: [],
    };
  }

  const itens = itensBrutos.slice(0, 30).map((b): ItemLido => {
    const avisos: string[] = [];

    // Referência: confere com o cadastro (ignora espaços, traços e maiúsculas)
    let referencia = limparTexto(b?.referencia);
    let produto: ProdutoDoCadastro | undefined;
    if (referencia) {
      produto = produtos.find(p => semPontuacao(p.referencia) === semPontuacao(referencia!));
      if (produto) referencia = produto.referencia;
      else avisos.push(`A referência "${referencia}" não está no cadastro de produtos. Cadastre o produto ou corrija a referência.`);
    }

    let largura = limparNumero(b?.largura);
    const larguraDoCadastro = produto ? limparNumero(String(produto.largura ?? "")) : null;
    if (largura === null && larguraDoCadastro !== null) {
      largura = larguraDoCadastro;
      avisos.push(`A largura não estava no documento: usei a do cadastro (${larguraDoCadastro} mm).`);
    } else if (largura !== null && larguraDoCadastro !== null && largura !== larguraDoCadastro) {
      avisos.push(`A largura lida (${largura} mm) é diferente da cadastrada para ${referencia} (${larguraDoCadastro} mm).`);
    }

    let cor = limparTexto(b?.cor);
    if (cor === null && produto?.cor) {
      cor = String(produto.cor);
      avisos.push(`A cor não estava no documento: usei a do cadastro (${cor}).`);
    }

    const metrosLidos = limparNumero(b?.metros);
    const metros = metrosLidos !== null ? Math.round(metrosLidos) : null;
    if (metrosLidos !== null && metrosLidos !== metros) {
      avisos.push(`A quantidade ${String(metrosLidos).replace(".", ",")} m foi arredondada para ${metros} m.`);
    }

    const dataEntrega = limparData(b?.dataEntrega);
    let dataEntrada = limparData(b?.dataEntrada);
    if (dataEntrada === null) {
      dataEntrada = hoje;
      avisos.push(`A data de entrada não estava no documento: usei hoje (${dataBr(hoje)}).`);
    }
    if (dataEntrega !== null && dataEntrega < hoje) {
      avisos.push(`A data de entrega lida (${dataBr(dataEntrega)}) já passou. Confira se o ano e o mês estão certos.`);
    }
    if (dataEntrega !== null && dataEntrega < dataEntrada) {
      avisos.push(`A data de entrega (${dataBr(dataEntrega)}) é anterior à data de entrada (${dataBr(dataEntrada)}).`);
    }

    const duvidosos: string[] = Array.isArray(b?.camposDuvidosos) ? b.camposDuvidosos.filter((c: unknown) => typeof c === "string") : [];
    if (duvidosos.length > 0) {
      const nomes = Array.from(new Set(duvidosos.map(c => NOMES_DOS_CAMPOS[c] || c)));
      avisos.unshift(`Leitura incerta em: ${nomes.join(", ")}. Confira com o documento.`);
    }

    const item: ItemLido = {
      op: limparTexto(b?.op),
      cliente: limparTexto(b?.cliente),
      referencia,
      referenciaCadastrada: !!produto,
      largura,
      cor,
      corBorracha: limparTexto(b?.corBorracha) ?? (produto?.corBorracha ? String(produto.corBorracha) : null),
      metros,
      dataEntrada,
      dataEntrega,
      observacoes: limparTexto(b?.observacoes),
      camposFaltando: [],
      avisos,
    };
    item.camposFaltando = CAMPOS_OBRIGATORIOS.filter(([campo]) => item[campo] === null).map(([, nome]) => nome);
    return item;
  });

  return { legivel: true, motivoIlegivel: null, itens };
}

// ---------- Chamada à OpenAI ----------
export async function lerOrdemDeProducao(entrada: {
  arquivoBase64: string;
  tipoMime: TipoAceito;
  nomeArquivo?: string;
  produtos: ProdutoDoCadastro[];
  hoje: string;
}): Promise<ResultadoDaLeitura> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("A leitura de ordens precisa da chave OPENAI_API_KEY configurada no servidor.");
  }

  const dataUrl = `data:${entrada.tipoMime};base64,${entrada.arquivoBase64}`;
  const anexo = entrada.tipoMime === "application/pdf"
    ? { type: "file", file: { filename: entrada.nomeArquivo || "ordem.pdf", file_data: dataUrl } }
    : { type: "image_url", image_url: { url: dataUrl, detail: "high" } };

  const controle = new AbortController();
  const tempo = setTimeout(() => controle.abort(), 50_000);
  let resposta: Response;
  try {
    resposta = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: controle.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        // Modelo que lê imagem e PDF. Pode ser trocado pela variável OPENAI_VISION_MODEL.
        model: process.env.OPENAI_VISION_MODEL || "gpt-4o",
        temperature: 0,
        max_tokens: 2500,
        response_format: { type: "json_schema", json_schema: ESQUEMA_DA_LEITURA },
        messages: [
          { role: "system", content: montarInstrucoes(entrada.produtos, entrada.hoje) },
          { role: "user", content: [{ type: "text", text: "Leia esta ordem de produção e devolva os dados." }, anexo] },
        ],
      }),
    });
  } catch (erro: any) {
    if (erro?.name === "AbortError") throw new Error("A leitura demorou demais. Tente de novo com uma foto mais leve ou só a página da ordem.");
    throw new Error("Não consegui falar com o serviço de leitura. Confira a internet e tente de novo.");
  } finally {
    clearTimeout(tempo);
  }

  if (!resposta.ok) {
    const detalhe = await resposta.text();
    console.error("[LeituraOrdem] Erro da OpenAI:", resposta.status, detalhe.slice(0, 500));
    if (resposta.status === 401) throw new Error("A chave da OpenAI configurada no servidor é inválida.");
    if (resposta.status === 429) throw new Error("O limite de uso da OpenAI foi atingido. Tente de novo em alguns minutos.");
    throw new Error("O serviço de leitura recusou o arquivo. Tente uma foto mais nítida ou um PDF menor.");
  }

  const dados: any = await resposta.json();
  const mensagem = dados?.choices?.[0]?.message;
  if (mensagem?.refusal) {
    return { legivel: false, motivoIlegivel: "O serviço de leitura não aceitou este arquivo.", itens: [] };
  }
  let bruto: any;
  try {
    bruto = JSON.parse(consertarAcentos(mensagem?.content || ""));
  } catch {
    throw new Error("A leitura voltou incompleta. Tente de novo.");
  }
  return conferirLeitura(bruto, entrada.produtos, entrada.hoje);
}
