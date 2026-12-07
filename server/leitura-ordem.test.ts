import { describe, it, expect } from 'vitest';
import { conferirLeitura, limparData, montarInstrucoes } from './leituraOrdem';

/**
 * A leitura por arquivo/foto vem de um modelo de IA. Estes testes garantem que
 * o sistema CONFERE o que veio antes de preencher a tela: não aceita data que
 * não existe, avisa o que é duvidoso e nunca inventa campo que faltou.
 */
const produtos = [
  { referencia: 'EL389', nome: 'Elastico sarja', largura: '30', cor: 'preto', corBorracha: null },
  { referencia: 'ELBI082', nome: 'Bi elastico', largura: '9', cor: 'praia', corBorracha: 'branca' },
];
const hoje = '2026-12-07';

const item = (d: any = {}) => ({
  op: '55.872', cliente: 'Usaflex', referencia: 'EL389', largura: 30, cor: 'Preto', corBorracha: null,
  metros: 1250, dataEntrada: '2026-12-07', dataEntrega: '2026-12-18', observacoes: null, camposDuvidosos: [], ...d,
});
const ler = (itens: any[], extra: any = {}) => conferirLeitura({ legivel: true, motivoIlegivel: null, itens, ...extra }, produtos, hoje);

describe('Conferência da leitura de ordem', () => {
  it('leitura completa passa sem avisos', () => {
    const r = ler([item()]);
    expect(r.legivel).toBe(true);
    expect(r.itens[0]).toMatchObject({ op: '55.872', referencia: 'EL389', referenciaCadastrada: true, largura: 30, metros: 1250 });
    expect(r.itens[0].camposFaltando).toEqual([]);
    expect(r.itens[0].avisos).toEqual([]);
  });

  it('casa a referência com o cadastro ignorando traço, espaço e maiúsculas', () => {
    expect(ler([item({ referencia: 'el-389' })]).itens[0].referencia).toBe('EL389');
    expect(ler([item({ referencia: 'EL 389' })]).itens[0].referenciaCadastrada).toBe(true);
  });

  it('referência fora do cadastro é mantida como lida e gera aviso', () => {
    const r = ler([item({ referencia: 'EL999' })]).itens[0];
    expect(r.referencia).toBe('EL999');
    expect(r.referenciaCadastrada).toBe(false);
    expect(r.avisos.join(' ')).toContain('não está no cadastro');
  });

  it('não inventa campo que faltou: lista em camposFaltando', () => {
    const r = ler([item({ op: null, metros: null, dataEntrega: '   ' })]).itens[0];
    expect(r.op).toBeNull();
    expect(r.metros).toBeNull();
    expect(r.dataEntrega).toBeNull();
    expect(r.camposFaltando).toEqual(['OP', 'Quantidade (metros)', 'Data de entrega']);
  });

  it('rejeita data que não existe ou em formato errado', () => {
    expect(limparData('2026-02-31')).toBeNull();
    expect(limparData('18/12/2026')).toBeNull();
    expect(limparData('1926-12-18')).toBeNull();
    expect(limparData('2026-12-18')).toBe('2026-12-18');
  });

  it('avisa quando a data de entrega já passou ou é antes da entrada', () => {
    expect(ler([item({ dataEntrega: '2026-11-30' })]).itens[0].avisos.join(' ')).toContain('já passou');
    expect(ler([item({ dataEntrada: '2026-12-20', dataEntrega: '2026-12-18' })]).itens[0].avisos.join(' ')).toContain('anterior à data de entrada');
  });

  it('sem data de entrada usa hoje e avisa', () => {
    const r = ler([item({ dataEntrada: null })]).itens[0];
    expect(r.dataEntrada).toBe(hoje);
    expect(r.avisos.join(' ')).toContain('usei hoje (07/12/2026)');
  });

  it('largura e cor ausentes vêm do cadastro, com aviso; largura diferente também avisa', () => {
    const semLargura = ler([item({ largura: null, cor: null })]).itens[0];
    expect(semLargura.largura).toBe(30);
    expect(semLargura.cor).toBe('preto');
    expect(semLargura.avisos).toHaveLength(2);
    expect(ler([item({ largura: 40 })]).itens[0].avisos.join(' ')).toContain('diferente da cadastrada');
  });

  it('aceita número que veio como texto no padrão brasileiro e arredonda metros', () => {
    const r = ler([item({ metros: '1.250,6', largura: '30mm' })]).itens[0];
    expect(r.metros).toBe(1251);
    expect(r.largura).toBe(30);
    expect(r.avisos.join(' ')).toContain('arredondada');
  });

  it('quantidade zero ou negativa não é aceita', () => {
    expect(ler([item({ metros: 0 })]).itens[0].metros).toBeNull();
    expect(ler([item({ metros: -5 })]).itens[0].camposFaltando).toContain('Quantidade (metros)');
  });

  it('campos que o modelo marcou como duvidosos viram o primeiro aviso', () => {
    const r = ler([item({ camposDuvidosos: ['metros', 'dataEntrega'] })]).itens[0];
    expect(r.avisos[0]).toBe('Leitura incerta em: quantidade, data de entrega. Confira com o documento.');
  });

  it('ordem com várias linhas devolve um item por produto', () => {
    const r = ler([item(), item({ referencia: 'ELBI082', largura: 9, cor: 'praia', metros: 300 })]);
    expect(r.itens).toHaveLength(2);
    expect(r.itens[1].corBorracha).toBe('branca'); // veio do cadastro
  });

  it('arquivo que não é ordem ou veio vazio é recusado com mensagem fixa', () => {
    const naoEhOrdem = conferirLeitura({ legivel: false, motivoIlegivel: '\u001b[1mlista de compras', itens: [] }, produtos, hoje);
    expect(naoEhOrdem.legivel).toBe(false);
    expect(naoEhOrdem.motivoIlegivel).not.toContain('\u001b');
    expect(ler([]).legivel).toBe(false);
    expect(conferirLeitura(null, produtos, hoje).legivel).toBe(false);
    expect(conferirLeitura('texto solto', produtos, hoje).legivel).toBe(false);
  });

  it('limpa caracteres de controle dos textos lidos', () => {
    expect(ler([item({ cliente: 'Usaflex\u0000 \u001b[1mCalçados\n S/A' })]).itens[0].cliente).toBe('Usaflex [1mCalçados S/A');
  });

  it('as instruções mandam não inventar e levam o cadastro e a data de hoje', () => {
    const texto = montarInstrucoes(produtos, hoje);
    expect(texto).toContain('Nunca invente');
    expect(texto).toContain('EL389');
    expect(texto).toContain('Hoje é 2026-12-07');
  });
});
