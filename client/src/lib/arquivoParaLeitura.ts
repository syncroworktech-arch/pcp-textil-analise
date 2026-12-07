/**
 * Prepara o arquivo ou a foto da ordem de produção para enviar à leitura.
 *
 * - Fotos de celular costumam ter 3 a 10 MB. Aqui elas são reduzidas (lado
 *   maior de até 2000 px, JPEG) para ficar leves e subir rápido, sem perder
 *   a legibilidade do texto.
 * - PDF vai como está, com limite de tamanho.
 */

export type TipoParaLeitura = "image/jpeg" | "image/png" | "image/webp" | "application/pdf";

export interface ArquivoPreparado {
  arquivoBase64: string;
  tipoMime: TipoParaLeitura;
  nomeArquivo: string;
  /** Endereço local para mostrar a miniatura (só imagens). */
  previa?: string;
}

const LADO_MAXIMO = 2000;
/** Limite do PDF: 3 MB (a hospedagem aceita cerca de 4,5 MB por envio). */
export const TAMANHO_MAXIMO_PDF = 3 * 1024 * 1024;
const TAMANHO_MAXIMO_FOTO_ORIGINAL = 25 * 1024 * 1024;

function lerComoBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result).split(",")[1] || "");
    leitor.onerror = () => reject(new Error("Não consegui abrir o arquivo."));
    leitor.readAsDataURL(blob);
  });
}

async function carregarImagem(arquivo: File): Promise<{ largura: number; altura: number; desenhar: (ctx: CanvasRenderingContext2D, l: number, a: number) => void; liberar: () => void }> {
  // createImageBitmap respeita a rotação que o celular grava na foto
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(arquivo, { imageOrientation: "from-image" } as ImageBitmapOptions);
      return {
        largura: bitmap.width,
        altura: bitmap.height,
        desenhar: (ctx, l, a) => ctx.drawImage(bitmap, 0, 0, l, a),
        liberar: () => bitmap.close(),
      };
    } catch {
      // cai para o <img> abaixo
    }
  }
  const url = URL.createObjectURL(arquivo);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("FORMATO"));
    el.src = url;
  });
  return {
    largura: img.naturalWidth,
    altura: img.naturalHeight,
    desenhar: (ctx, l, a) => ctx.drawImage(img, 0, 0, l, a),
    liberar: () => URL.revokeObjectURL(url),
  };
}

export async function prepararArquivoParaLeitura(arquivo: File): Promise<ArquivoPreparado> {
  const nome = arquivo.name || "ordem";
  const ehPdf = arquivo.type === "application/pdf" || /\.pdf$/i.test(nome);
  const ehImagem = arquivo.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif)$/i.test(nome);

  if (ehPdf) {
    if (arquivo.size > TAMANHO_MAXIMO_PDF) {
      throw new Error("O PDF tem mais de 3 MB. Envie só a página da ordem ou tire uma foto dela.");
    }
    return { arquivoBase64: await lerComoBase64(arquivo), tipoMime: "application/pdf", nomeArquivo: nome };
  }

  if (!ehImagem) {
    throw new Error("Formato não aceito. Envie uma foto (JPG ou PNG) ou um PDF da ordem de produção.");
  }
  if (arquivo.size > TAMANHO_MAXIMO_FOTO_ORIGINAL) {
    throw new Error("A imagem é grande demais (mais de 25 MB).");
  }

  let imagem;
  try {
    imagem = await carregarImagem(arquivo);
  } catch {
    throw new Error("Este navegador não conseguiu abrir a imagem. Se for foto de iPhone (HEIC), envie como JPG ou tire a foto pelo botão \"Tirar foto\".");
  }

  try {
    const escala = Math.min(1, LADO_MAXIMO / Math.max(imagem.largura, imagem.altura));
    const largura = Math.max(1, Math.round(imagem.largura * escala));
    const altura = Math.max(1, Math.round(imagem.altura * escala));
    const canvas = document.createElement("canvas");
    canvas.width = largura;
    canvas.height = altura;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Não consegui preparar a imagem neste navegador.");
    // Fundo branco para PNG com transparência não virar preto no JPEG
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, largura, altura);
    imagem.desenhar(ctx, largura, altura);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    return {
      arquivoBase64: dataUrl.split(",")[1] || "",
      tipoMime: "image/jpeg",
      nomeArquivo: nome.replace(/\.[^.]+$/, "") + ".jpg",
      previa: dataUrl,
    };
  } finally {
    imagem.liberar();
  }
}
