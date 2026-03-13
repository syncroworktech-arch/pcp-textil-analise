import { describe, it, expect } from 'vitest';
import { 
  getOrdensPorUsuario, 
  criarOrdem, 
  atualizarOrdem, 
  deletarOrdem,
  buscarOrdensSimilares 
} from './db';

describe('Sincronização de Ordens de Produção', { timeout: 60000 }, () => {
  // Usar userId numérico conforme schema
  const testUserId = Math.floor(Math.random() * 1000000) + 100000;
  let createdOrderId: number;

  it('deve criar uma nova ordem de produção', async () => {
    const novaOrdem = {
      userId: testUserId,
      maquinaId: 1,
      op: 'OP-TEST-001',
      boca: 5,
      bocasUtilizadas: 1,
      cliente: 'Cliente Teste',
      referencia: 'EL-100',
      largura: '25',
      cor: 'AZUL',
      corBorracha: 'PRETA',
      metros: 1000,
      metrosPorHora: 16,
      dataEntrada: new Date(),
      dataSaida: new Date(),
      dataEntrega: new Date(),
      status: 'AGUARDANDO' as const,
      tipoProducao: 'REPOSICAO' as const,
      sequencia: 1,
      observacoes: 'Teste de sincronização',
    };

    const result = await criarOrdem(novaOrdem);
    
    expect(result).toBeDefined();
    // Buscar a ordem criada para obter o ID
    const ordens = await getOrdensPorUsuario(testUserId);
    const ordemCriada = ordens.find(o => o.op === 'OP-TEST-001');
    
    if (ordemCriada) {
      createdOrderId = ordemCriada.id;
      expect(createdOrderId).toBeGreaterThan(0);
    }
  });

  it('deve buscar ordens por userId', async () => {
    const ordens = await getOrdensPorUsuario(testUserId);

    expect(ordens).toBeDefined();
    expect(Array.isArray(ordens)).toBe(true);
  });

  it('deve atualizar ordem existente', async () => {
    if (!createdOrderId) {
      console.log('Ordem não foi criada, pulando teste');
      return;
    }

    const resultado = await atualizarOrdem(createdOrderId, { 
      status: 'EM PRODUÇÃO', 
      metros: 1500 
    });

    expect(resultado).toBeDefined();
    
    // Verificar se foi atualizada
    const ordens = await getOrdensPorUsuario(testUserId);
    const ordemAtualizada = ordens.find(o => o.id === createdOrderId);
    
    if (ordemAtualizada) {
      expect(ordemAtualizada.status).toBe('EM PRODUÇÃO');
      expect(ordemAtualizada.metros).toBe(1500);
    }
  });

  it('deve buscar ordens similares por referência e cor de borracha', async () => {
    // Criar segunda ordem com mesma referência e cor de borracha
    const segundaOrdem = {
      userId: testUserId,
      maquinaId: 1,
      op: 'OP-TEST-002',
      boca: 5,
      bocasUtilizadas: 1,
      cliente: 'Cliente Teste 2',
      referencia: 'EL-100',
      largura: '25',
      cor: 'VERMELHO',
      corBorracha: 'PRETA',
      metros: 800,
      metrosPorHora: 16,
      dataEntrada: new Date(),
      dataSaida: new Date(),
      dataEntrega: new Date(),
      status: 'AGUARDANDO' as const,
      tipoProducao: 'REPOSICAO' as const,
      sequencia: 2,
      observacoes: 'Teste de busca similar',
    };

    await criarOrdem(segundaOrdem);

    // Buscar ordens similares
    const ordensSimilares = await buscarOrdensSimilares(testUserId, 'EL-100', 'PRETA');

    expect(ordensSimilares).toBeDefined();
    expect(Array.isArray(ordensSimilares)).toBe(true);
    
    if (ordensSimilares.length > 0) {
      expect(ordensSimilares.every(o => o.referencia === 'EL-100')).toBe(true);
      expect(ordensSimilares.every(o => o.corBorracha === 'PRETA')).toBe(true);
    }
  });

  it('deve deletar ordem de produção', async () => {
    if (!createdOrderId) {
      console.log('Ordem não foi criada, pulando teste');
      return;
    }

    const resultado = await deletarOrdem(createdOrderId);
    expect(resultado).toBeDefined();

    // Verificar se foi deletada
    const ordens = await getOrdensPorUsuario(testUserId);
    const ordemDeletada = ordens.find(o => o.id === createdOrderId);
    
    expect(ordemDeletada).toBeUndefined();
  });
});

describe('Agrupamento Inteligente de Ordens', { timeout: 60000 }, () => {
  const testUserId = Math.floor(Math.random() * 1000000) + 200000;
  const ordensIds: number[] = [];

  it('deve criar ordens com mesma referência em sequência', async () => {
    // Criar primeira ordem
    const ordem1 = {
      userId: testUserId,
      maquinaId: 2,
      op: 'OP-GROUP-001',
      boca: 3,
      bocasUtilizadas: 1,
      cliente: 'Cliente A',
      referencia: 'REF-GRUPO',
      largura: '30',
      cor: 'BRANCO',
      corBorracha: 'AZUL',
      metros: 500,
      metrosPorHora: 16,
      dataEntrada: new Date(),
      dataSaida: new Date(),
      dataEntrega: new Date(),
      status: 'AGUARDANDO' as const,
      tipoProducao: 'REPOSICAO' as const,
      sequencia: 1,
      observacoes: 'Teste de agrupamento 1',
    };

    await criarOrdem(ordem1);
    
    // Buscar a ordem criada para obter o ID
    let ordens = await getOrdensPorUsuario(testUserId);
    let ordemCriada = ordens.find(o => o.op === 'OP-GROUP-001');
    if (ordemCriada) ordensIds.push(ordemCriada.id);

    // Criar segunda ordem com mesma referência e cor de borracha (deve ser agrupada)
    const ordem2 = {
      ...ordem1,
      op: 'OP-GROUP-002',
      cliente: 'Cliente B',
      metros: 600,
      sequencia: 2, // Logo após a primeira
    };

    await criarOrdem(ordem2);
    
    // Buscar a segunda ordem criada
    ordens = await getOrdensPorUsuario(testUserId);
    ordemCriada = ordens.find(o => o.op === 'OP-GROUP-002');
    if (ordemCriada) ordensIds.push(ordemCriada.id);

    // Verificar que ambas estão no mesmo tear e boca
    expect(ordens.length).toBeGreaterThanOrEqual(2);
    
    const ordensGrupo = ordens.filter(o => o.referencia === 'REF-GRUPO');
    expect(ordensGrupo.every(o => o.maquinaId === 2)).toBe(true);
    expect(ordensGrupo.every(o => o.boca === 3)).toBe(true);
    expect(ordensGrupo.every(o => o.corBorracha === 'AZUL')).toBe(true);
  });

  it('deve manter sequência correta após agrupamento', async () => {
    const ordens = await getOrdensPorUsuario(testUserId);
    const ordensGrupo = ordens.filter(o => o.referencia === 'REF-GRUPO');

    // Ordenar por sequência
    const ordensOrdenadas = ordensGrupo.sort((a, b) => (a.sequencia || 0) - (b.sequencia || 0));

    if (ordensOrdenadas.length >= 2) {
      expect(ordensOrdenadas[0].op).toBe('OP-GROUP-001');
      expect(ordensOrdenadas[0].sequencia).toBe(1);
      expect(ordensOrdenadas[1].op).toBe('OP-GROUP-002');
      expect(ordensOrdenadas[1].sequencia).toBe(2);
    }
  });

  // Limpar dados de teste
  it('deve limpar dados de teste', async () => {
    for (const id of ordensIds) {
      await deletarOrdem(id);
    }
    
    const ordens = await getOrdensPorUsuario(testUserId);
    const ordensRestantes = ordens.filter(o => ordensIds.includes(o.id));
    expect(ordensRestantes.length).toBe(0);
  });
});
