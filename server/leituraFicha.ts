/**
 * LEITURA DE FICHA TÉCNICA DE PRODUTO POR ARQUIVO OU FOTO
 *
 * O usuário envia o PDF, a imagem ou uma foto da ficha técnica. Um modelo de
 * visão da OpenAI lê o documento e devolve os dados do produto; depois este
 * arquivo CONFERE o que veio antes de a tela preencher o cadastro.
 *
 * - O modelo é instruído a NÃO inventar: o que não está na ficha volta vazio.
 * - Nada é cadastrado sozinho: a tela preenche e o usuário confirma.
 * - Tudo o que é duvidoso vira aviso para conferir.
 */
import type { TipoAceito } from "./leituraOrdem";

export interface ProdutoLido {
  referencia: string | null;
  /** Descrição/nome do produto. */
  nome: string | null;
  metrosPorHora: number | null;
  /** Milímetros. */
  largura: number | null;
  cor: string | null;
  corBorracha: string | null;
  /** Outras informações úteis da ficha (composição, elasticidade, etc.). */
  observacoes: string | null;
  /** true quando já existe produto com esta referência no cadastro. */
  jaCadastrado: boolean;
  /** Campos obrigatórios do cadastro que não estavam na ficha. */
  camposFaltando: string[];
  avisos: string[];
}

export interface ResultadoDaFicha {
  legivel: boolean;
  motivoIlegivel: string | null;
  produto: ProdutoLido | null;
}

const texto = { type: ["string", "null"] };
const numero = { type: ["number", "null"] };

export const ESQUEMA_DA_FICHA = {
  name: "leitura_ficha_tecnica",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    required: ["legivel", "motivoIlegivel", "referencia", "nome", "metrosPorHora", "largura", "cor", "corBorracha", "observacoes", "camposDuvidosos"],
    properties: {
      legivel: { type: "boolean", description: "false se o arquivo não é uma ficha técnica de produto ou não dá para ler" },
      motivoIlegivel: texto,
      referencia: { ...texto, description: "Código/referência do produto, exatamente como está escrito (ex.: EL389)" },
      nome: { ...texto, description: "Descrição ou nome do produto (ex.: Elástico revestido 30 mm)" },
      metrosPorHora: { ...numero, description: "Velocidade de produção em METROS POR HORA. Converta m/min multiplicando por 60. Só preencha se a ficha informar a velocidade/produção." },
      largura: { ...numero, description: "Largura em MILÍMETROS (converta cm para mm)" },
      cor: { ...texto, description: "Cor padrão do produto, se a ficha informar" },
      corBorracha: { ...texto, description: "Cor da borracha/elastano/látex, se a ficha informar" },
      observacoes: { ...texto, description: "Resumo curto de outros dados técnicos da ficha (composição, elasticidade, fios)" },
      camposDuvidosos: {
        type: "array",
        items: { type: "string" },
        description: "Nomes dos campos acima em que a leitura ficou incerta (rasura, borrado, letra ruim)",
      },
    },
  },
} as const;

export const INSTRUCOES_DA_FICHA = `Você lê fichas técnicas de produtos de uma fábrica têxtil de elásticos e fitas e devolve os dados em JSON.

REGRAS:
1. Copie apenas o que está ESCRITO no documento. Nunca invente, deduza ou complete. Campo que não aparece ou não dá para ler = null.
2. Se o arquivo não for uma ficha técnica de produto, ou estiver ilegível, devolva legivel=false e explique em motivoIlegivel.
3. Números no Brasil usam ponto para milhar e vírgula para decimal: "1.200" = 1200; "16,5" = 16.5.
4. Largura em MILÍMETROS. "3 cm" = 30. "30mm" = 30.
5. metrosPorHora é a velocidade de produção. "m/h" vai direto; "m/min" multiplique por 60. Se a ficha só der velocidade em outra unidade (rpm, batidas, picks), devolva null e cite o valor em observacoes.
6. Se a ficha tiver mais de um produto, leia só o primeiro e diga em observacoes que há outros.
8. Escreva as letras acentuadas diretamente no texto (á, ç, ã, é). Nunca use códigos de escape unicode.
7. Se algum campo estiver rasurado, borrado ou com letra difícil, preencha com a melhor leitura e coloque o nome do campo em camposDuvidosos.`;

/**
 * O modelo às vezes devolve letras acentuadas com dois zeros a mais no código de
 * escape (u0000e7 em vez de u00e7, o ç). Conserta isso no texto JSON, antes de interpretar.
 */
export function consertarAcentos(json: string): string {
  return json.replace(/\\u0000([0-9a-fA-F]{2})/g, "\\u00$1");
}

const limparTexto = (v: unknown, limite = 300): string | null => {
  if (typeof v !== "string") return null;
  const t = v.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, limite);
  return t.length > 0 ? t : null;
};

const limparNumero = (v: unknown): number | null => {
  if (typeof v === "number" && Number.isFinite(v) && v > 0) return v;
  if (typeof v === "string") {
    const s = v.trim().replace(/[^\d.,]/g, "");
    if (!s) return null;
    const n = parseFloat(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  return null;
};

const semPontuacao = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

const NOMES_DOS_CAMPOS: Record<string, string> = {
  referencia: "referência", nome: "descrição", metrosPorHora: "metros por hora", largura: "largura",
  cor: "cor", corBorracha: "cor da borracha", observacoes: "observações",
};

/** Confere o que o modelo devolveu. Função pura: não chama rede nem banco. */
export function conferirFicha(bruto: any, referenciasCadastradas: string[]): ResultadoDaFicha {
  const ilegivel: ResultadoDaFicha = {
    legivel: false,
    // Mensagem fixa: o texto livre do modelo não é confiável para mostrar na tela
    motivoIlegivel: "Este arquivo não parece ser uma ficha técnica de produto, ou não deu para ler. Tente uma foto mais nítida, de frente e bem iluminada.",
    produto: null,
  };
  if (!bruto || typeof bruto !== "object" || bruto.legivel === false) return ilegivel;

  const avisos: string[] = [];
  const referencia = limparTexto(bruto.referencia, 60);
  const nome = limparTexto(bruto.nome, 160);

  let metrosPorHora = limparNumero(bruto.metrosPorHora);
  if (metrosPorHora !== null) {
    metrosPorHora = Math.round(metrosPorHora * 100) / 100;
    if (metrosPorHora > 2000) {
      avisos.push(`A velocidade lida (${metrosPorHora} m/h) é muito alta. Confira se a unidade da ficha é mesmo metros por hora.`);
    }
  }

  let largura = limparNumero(bruto.largura);
  if (largura !== null) {
    largura = Math.round(largura * 10) / 10;
    if (largura > 500) avisos.push(`A largura lida (${largura} mm) é muito grande. Confira se a ficha está em milímetros.`);
  }

  // Nada legível de útil: trata como ilegível
  if (!referencia && !nome && metrosPorHora === null && largura === null) return ilegivel;

  const jaCadastrado = !!referencia && referenciasCadastradas.some(r => semPontuacao(r) === semPontuacao(referencia));
  if (jaCadastrado) {
    avisos.push(`Já existe um produto com a referência ${referencia} no cadastro. Se for o mesmo, edite o que já existe em vez de criar outro.`);
  }

  const duvidosos: string[] = Array.isArray(bruto.camposDuvidosos) ? bruto.camposDuvidosos.filter((c: unknown) => typeof c === "string") : [];
  if (duvidosos.length > 0) {
    const nomes = Array.from(new Set(duvidosos.map(c => NOMES_DOS_CAMPOS[c] || c)));
    avisos.unshift(`Leitura incerta em: ${nomes.join(", ")}. Confira com a ficha.`);
  }

  const camposFaltando: string[] = [];
  if (!referencia) camposFaltando.push("Referência");
  if (!nome) camposFaltando.push("Descrição");
  if (metrosPorHora === null) camposFaltando.push("Metros/Hora");

  return {
    legivel: true,
    motivoIlegivel: null,
    produto: {
      referencia, nome, metrosPorHora, largura,
      cor: limparTexto(bruto.cor, 60),
      corBorracha: limparTexto(bruto.corBorracha, 60),
      observacoes: limparTexto(bruto.observacoes, 500),
      jaCadastrado, camposFaltando, avisos,
    },
  };
}

export async function lerFichaTecnica(entrada: {
  arquivoBase64: string;
  tipoMime: TipoAceito;
  nomeArquivo?: string;
  referenciasCadastradas: string[];
}): Promise<ResultadoDaFicha> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("A leitura de fichas precisa da chave OPENAI_API_KEY configurada no servidor.");
  }

  const dataUrl = `data:${entrada.tipoMime};base64,${entrada.arquivoBase64}`;
  const anexo = entrada.tipoMime === "application/pdf"
    ? { type: "file", file: { filename: entrada.nomeArquivo || "ficha.pdf", file_data: dataUrl } }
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
        model: process.env.OPENAI_VISION_MODEL || "gpt-4o",
        temperature: 0,
        max_tokens: 1200,
        response_format: { type: "json_schema", json_schema: ESQUEMA_DA_FICHA },
        messages: [
          { role: "system", content: INSTRUCOES_DA_FICHA },
          { role: "user", content: [{ type: "text", text: "Leia esta ficha técnica e devolva os dados do produto." }, anexo] },
        ],
      }),
    });
  } catch (erro: any) {
    if (erro?.name === "AbortError") throw new Error("A leitura demorou demais. Tente de novo com uma foto mais leve ou só a página da ficha.");
    throw new Error("Não consegui falar com o serviço de leitura. Confira a internet e tente de novo.");
  } finally {
    clearTimeout(tempo);
  }

  if (!resposta.ok) {
    const detalhe = await resposta.text();
    console.error("[LeituraFicha] Erro da OpenAI:", resposta.status, detalhe.slice(0, 500));
    if (resposta.status === 401) throw new Error("A chave da OpenAI configurada no servidor é inválida.");
    if (resposta.status === 429) throw new Error("O limite de uso da OpenAI foi atingido. Tente de novo em alguns minutos.");
    throw new Error("O serviço de leitura recusou o arquivo. Tente uma foto mais nítida ou um PDF menor.");
  }

  const dados: any = await resposta.json();
  const mensagem = dados?.choices?.[0]?.message;
  if (mensagem?.refusal) {
    return { legivel: false, motivoIlegivel: "O serviço de leitura não aceitou este arquivo.", produto: null };
  }
  let bruto: any;
  try {
    bruto = JSON.parse(consertarAcentos(mensagem?.content || ""));
  } catch {
    throw new Error("A leitura voltou incompleta. Tente de novo.");
  }
  return conferirFicha(bruto, entrada.referenciasCadastradas);
}
