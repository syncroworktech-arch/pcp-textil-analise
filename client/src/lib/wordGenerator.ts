import { Document, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType, AlignmentType, BorderStyle, VerticalAlign } from 'docx';
import { saveAs } from 'file-saver';

interface MontagemData {
  id: number;
  tear: string;
  prioridade: string;
  cliente: string;
  op: string;
  referencia: string;
  largura: string;
  cor: string;
  metros: string;
  entrada: string;
  saida: string;
  entrega: string;
}

interface RelatorioData {
  id: number;
  tear: string;
  boca: number;
  cliente: string;
  op: string;
  referencia: string;
  largura: string;
  cor: string;
  metros: string;
  entrada: string;
  saida: string;
  entrega: string;
  status: string;
}

interface PrioridadeData {
  id: number;
  tear: string;
  referencia: string;
  cliente: string;
  cor: string;
  status: string;
}



const createBorder = () => ({
  top: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
  bottom: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
  left: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
  right: { style: BorderStyle.SINGLE, size: 1, color: '000000' },
});

const DEFAULT_FONT = 'Arial Black';

// Função para abrir Word automaticamente
const abrirWordAutomaticamente = async (doc: any, nomeArquivo: string) => {
  try {
    const blob = await Packer.toBlob(doc);
    
    // Salvar arquivo
    saveAs(blob, nomeArquivo);
    
    // Aguardar um pouco para o arquivo ser salvo
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Tentar abrir no Word (Windows)
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.src = `ms-word:ofe|u|${encodeURIComponent(nomeArquivo)}`;
    document.body.appendChild(iframe);
    
    setTimeout(() => {
      document.body.removeChild(iframe);
    }, 2000);
    
    return blob;
  } catch (error) {
    console.error('Erro ao abrir Word:', error);
    saveAs(await Packer.toBlob(doc), nomeArquivo);
  }
};

const createHeaderCell = (text: string) => new TableCell({
  children: [new Paragraph({
    children: [new TextRun({ text, bold: true, size: 18, font: DEFAULT_FONT, color: 'FFFFFF' })],
    alignment: AlignmentType.CENTER,
  })],
  shading: { fill: '000000' },
  borders: createBorder(),
  verticalAlign: VerticalAlign.CENTER,
  width: { size: 100 / 11, type: WidthType.PERCENTAGE },
});

const createDataCell = (text: string, isBlue: boolean = false) => new TableCell({
  children: [new Paragraph({
    children: [new TextRun({ 
      text, 
      size: 18, 
      font: DEFAULT_FONT,
      color: isBlue ? '0066FF' : '000000',
    })],
    alignment: AlignmentType.CENTER,
  })],
  borders: createBorder(),
  verticalAlign: VerticalAlign.CENTER,
  width: { size: 100 / 11, type: WidthType.PERCENTAGE },
});

export async function gerarWordMontagens(montagens: MontagemData[], tearFiltro?: string): Promise<Blob> {
  const montagensFiltradas = tearFiltro 
    ? montagens.filter(m => m.tear === tearFiltro)
    : montagens;
  
  const montagensOrdenadas = [...montagensFiltradas].sort((a, b) => {
    if (a.tear !== b.tear) return a.tear.localeCompare(b.tear);
    return a.prioridade.localeCompare(b.prioridade);
  });
  
  const teares = Array.from(new Set(montagensOrdenadas.map(m => m.tear)));
  
  const sections: any[] = [];
  
  teares.forEach((tear, idx) => {
    const montagensDoTear = montagensOrdenadas.filter(m => m.tear === tear);
    
    const titulo = new Paragraph({
      children: [new TextRun({ 
        text: `${tear} - ${montagensDoTear.length} MONTAGEM(NS)`,
        bold: true,
        size: 28,
        font: DEFAULT_FONT,
      })],
      alignment: AlignmentType.CENTER,
      spacing: { before: 200, after: 200 },
    });
    
    const headerRow = new TableRow({
      children: [
        createHeaderCell('PRIOR'),
        createHeaderCell('CLIENTE'),
        createHeaderCell('OP'),
        createHeaderCell('REF'),
        createHeaderCell('LARG'),
        createHeaderCell('COR'),
        createHeaderCell('METROS'),
        createHeaderCell('ENTRADA'),
        createHeaderCell('ENTREGA'),
        createHeaderCell('ANOT'),
      ],
      tableHeader: true,
    });
    
    const dataRows = montagensDoTear.map(m => new TableRow({
      children: [
        createDataCell(m.prioridade),
        createDataCell(m.cliente),
        createDataCell(m.op),
        createDataCell(m.referencia),
        createDataCell(m.largura),
        createDataCell(m.cor),
        createDataCell(m.metros),
        createDataCell(m.entrada),
        createDataCell(m.entrega),
        createDataCell(''),
      ],
    }));
    
    const table = new Table({
      rows: [headerRow, ...dataRows],
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: createBorder(),
    });
    
    sections.push(titulo, table);
    
    if (idx < teares.length - 1) {
      sections.push(new Paragraph({ text: '', spacing: { before: 400 } }));
    }
  });
  
  const doc = new Document({
    sections: [{
      properties: {},
      children: sections,
    }],
  });
  
  return await Packer.toBlob(doc);
}

export async function gerarWordRelatorio(ordens: RelatorioData[], tearsSelecionados: string[]): Promise<Blob> {
  const ordensFiltradas = ordens.filter(o => tearsSelecionados.includes(o.tear));
  
  const ordensOrdenadas = [...ordensFiltradas].sort((a, b) => {
    if (a.tear !== b.tear) return a.tear.localeCompare(b.tear);
    return a.boca - b.boca;
  });
  
  const teares = Array.from(new Set(ordensOrdenadas.map(o => o.tear)));
  
  const sections: any[] = [];
  
  teares.forEach((tear, idx) => {
    const ordensDoTear = ordensOrdenadas.filter(o => o.tear === tear);
    
    const titulo = new Paragraph({
      children: [new TextRun({ 
        text: `${tear} - ${ordensDoTear.length} ORDEM(NS)`,
        bold: true,
        size: 28,
        font: DEFAULT_FONT,
      })],
      alignment: AlignmentType.CENTER,
      spacing: { before: 200, after: 200 },
    });
    
    const headerRow = new TableRow({
      children: [
        createHeaderCell('BOCA'),
        createHeaderCell('CLIENTE'),
        createHeaderCell('OP'),
        createHeaderCell('REF'),
        createHeaderCell('LARG'),
        createHeaderCell('COR'),
        createHeaderCell('METROS'),
        createHeaderCell('ENTRADA'),
        createHeaderCell('SAÍDA'),
        createHeaderCell('ENTREGA'),
        createHeaderCell('ANOT'),
      ],
      tableHeader: true,
    });
    
    const dataRows = ordensDoTear.map(o => new TableRow({
      children: [
        createDataCell(String(o.boca)),
        createDataCell(o.cliente, o.status === 'AGUARDANDO'),
        createDataCell(o.op, o.status === 'AGUARDANDO'),
        createDataCell(o.referencia, o.status === 'AGUARDANDO'),
        createDataCell(o.largura, o.status === 'AGUARDANDO'),
        createDataCell(o.cor, o.status === 'AGUARDANDO'),
        createDataCell(o.metros, o.status === 'AGUARDANDO'),
        createDataCell(o.entrada, o.status === 'AGUARDANDO'),
        createDataCell(o.saida, o.status === 'AGUARDANDO'),
        createDataCell(o.entrega, o.status === 'AGUARDANDO'),
        createDataCell(''),
      ],
    }));
    
    const table = new Table({
      rows: [headerRow, ...dataRows],
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: createBorder(),
    });
    
    sections.push(titulo, table);
    
    if (idx < teares.length - 1) {
      sections.push(new Paragraph({ text: '', spacing: { before: 400 } }));
    }
  });
  
  const doc = new Document({
    sections: [{
      properties: {},
      children: sections,
    }],
  });
  
  return await Packer.toBlob(doc);
}

export async function gerarWordPrioridades(prioridades: PrioridadeData[]): Promise<Blob> {
  const prioridadesOrdenadas = [...prioridades].sort((a, b) => {
    const statusOrder = { 'urgente': 0, 'alta': 1, 'media': 2, 'normal': 3 };
    return statusOrder[a.status as keyof typeof statusOrder] - statusOrder[b.status as keyof typeof statusOrder];
  });
  
  const titulo = new Paragraph({
    children: [new TextRun({ 
      text: `PRIORIDADES - ${prioridadesOrdenadas.length} ITEM(NS)`,
      bold: true,
      size: 28,
      font: DEFAULT_FONT,
    })],
    alignment: AlignmentType.CENTER,
    spacing: { before: 200, after: 200 },
  });
  
  const headerRow = new TableRow({
    children: [
      createHeaderCell('TEAR'),
      createHeaderCell('REFERÊNCIA'),
      createHeaderCell('CLIENTE'),
      createHeaderCell('COR'),
      createHeaderCell('STATUS'),
    ],
    tableHeader: true,
  });
  
  const dataRows = prioridadesOrdenadas.map(p => new TableRow({
    children: [
      createDataCell(p.tear),
      createDataCell(p.referencia),
      createDataCell(p.cliente),
      createDataCell(p.cor),
      createDataCell(p.status.toUpperCase()),
    ],
  }));
  
  const table = new Table({
    rows: [headerRow, ...dataRows],
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: createBorder(),
  });
  
  const doc = new Document({
    sections: [{
      properties: {},
      children: [titulo, table],
    }],
  });
  
  return await Packer.toBlob(doc);
}

export function baixarWord(blob: Blob, nomeArquivo: string) {
  saveAs(blob, nomeArquivo);
}

export { abrirWordAutomaticamente, DEFAULT_FONT };
