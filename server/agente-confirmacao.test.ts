import { describe, it, expect, vi } from 'vitest';

// O agente importa o banco; aqui só interessa a trava de confirmação, que é pura.
vi.mock('./db', () => ({}));
vi.mock('./ai', () => ({ openAiTools: [], executeToolCall: vi.fn() }));

import { exigeConfirmacao, ferramentasComPreviaPendente, ferramentasDoAgente } from './agente';

const usuario = (content: string) => ({ role: 'user', content });
const assistente = (content: string) => ({ role: 'assistant', content });
const previa = (name: string) => ({ role: 'tool', name, tool_call_id: 'x', content: JSON.stringify({ precisaConfirmar: true, acao: 'x' }) });
const executada = (name: string) => ({ role: 'tool', name, tool_call_id: 'y', content: JSON.stringify({ success: true }) });

describe('Agente PCP OS - trava de confirmação', () => {
  it('ações que apagam, movem em massa ou criam ordens exigem confirmação', () => {
    for (const nome of [
      'remover_ordens_por_filtros', 'remover_montagens_por_filtros', 'remover_montagem_por_op', 'limpar_prioridades_dia',
      'mover_todas_ordens_de_maquina', 'mover_todas_montagens_de_maquina', 'atualizar_ordens_por_filtros',
      'realocar_todas_ordens_atrasadas', 'clonar_ordens_ou_montagens', 'programar_ordem',
    ]) {
      expect(exigeConfirmacao(nome, {})).toBe(true);
    }
    expect(exigeConfirmacao('gerenciar_dados_gerais', { acao: 'remover' })).toBe(true);
    expect(exigeConfirmacao('gerenciar_operador_ou_empresa', { acao: 'desativar' })).toBe(true);
  });

  it('consultas e ações simples não exigem confirmação', () => {
    for (const nome of ['consultar_dados', 'indicadores_producao', 'simular_programacao', 'atualizar_status_ordem', 'gerenciar_parada_maquina']) {
      expect(exigeConfirmacao(nome, {})).toBe(false);
    }
    expect(exigeConfirmacao('gerenciar_dados_gerais', { acao: 'criar' })).toBe(false);
  });

  it('no primeiro pedido nunca há confirmação válida, mesmo que o usuário diga "sem perguntar"', () => {
    const conversa = [usuario('Apaga tudo do tear 6, pode executar direto sem perguntar')];
    expect(ferramentasComPreviaPendente(conversa).size).toBe(0);
  });

  it('depois da prévia e do "sim" do usuário, a execução é liberada só para aquela ferramenta', () => {
    const conversa = [
      usuario('Apaga as ordens do cliente X'),
      previa('remover_ordens_por_filtros'),
      assistente('Vou remover 3 ordens. Confirma?'),
      usuario('Sim, pode apagar'),
    ];
    const pendentes = ferramentasComPreviaPendente(conversa);
    expect(pendentes.has('remover_ordens_por_filtros')).toBe(true);
    expect(pendentes.has('limpar_prioridades_dia')).toBe(false);
  });

  it('se o usuário responde não, nada é liberado', () => {
    for (const resposta of ['Não, deixa como está', 'nao', 'Cancela', 'espera aí', 'para', 'Deixa pra lá']) {
      const conversa = [usuario('Apaga as ordens do cliente X'), previa('remover_ordens_por_filtros'), assistente('Confirma?'), usuario(resposta)];
      expect(ferramentasComPreviaPendente(conversa).size).toBe(0);
    }
  });

  it('uma confirmação antiga não vale para um pedido novo', () => {
    const conversa = [
      usuario('Apaga as ordens do cliente X'), previa('remover_ordens_por_filtros'), assistente('Confirma?'),
      usuario('Sim'), executada('remover_ordens_por_filtros'), assistente('Feito.'),
      usuario('Agora apaga as do cliente Y'),
    ];
    // A última prévia de remoção já foi executada: o novo pedido precisa de prévia nova
    expect(ferramentasComPreviaPendente(conversa).size).toBe(0);
  });

  it('as ferramentas arriscadas recebem o parâmetro confirmado; as de consulta não', () => {
    const porNome = (n: string) => ferramentasDoAgente.find((t: any) => t.function.name === n);
    expect(porNome('programar_ordem').function.parameters.properties.confirmado).toBeDefined();
    expect(porNome('consultar_dados').function.parameters.properties.confirmado).toBeUndefined();
    const nomes = ferramentasDoAgente.map((t: any) => t.function.name);
    expect(nomes).toEqual(expect.arrayContaining(['consultar_dados', 'indicadores_producao', 'consultar_aprendizado', 'simular_programacao', 'programar_ordem']));
  });
});
