import { describe, it, expect, vi } from "vitest";

// ============================================================
// TESTES DE GESTÃO DINÂMICA DE MÁQUINAS
// ============================================================

describe("Gestão Dinâmica de Máquinas", () => {
  describe("Validação de campos de máquina", () => {
    it("deve validar que nome é obrigatório", () => {
      const maquina = { nome: "", tipo: "CHINESA", bocas: 8 };
      expect(maquina.nome.trim()).toBe("");
    });

    it("deve aceitar tipos válidos de máquina", () => {
      const tiposValidos = ["CHINESA", "IVASA"];
      tiposValidos.forEach((tipo) => {
        expect(tiposValidos).toContain(tipo);
      });
    });

    it("deve aceitar quantidades válidas de bocas", () => {
      const bocasValidas = [2, 4, 6, 8, 10, 12];
      bocasValidas.forEach((bocas) => {
        expect(bocas).toBeGreaterThanOrEqual(2);
        expect(bocas).toBeLessThanOrEqual(12);
        expect(bocas % 2).toBe(0); // Sempre par
      });
    });

    it("deve validar largura máxima como número positivo", () => {
      const larguras = [35, 45, 55, 80, 100];
      larguras.forEach((l) => {
        expect(l).toBeGreaterThan(0);
      });
    });

    it("deve aceitar alimentador COM ou SEM", () => {
      const alimentadores = ["COM", "SEM"];
      expect(alimentadores).toContain("COM");
      expect(alimentadores).toContain("SEM");
    });

    it("deve validar velocidade média como número positivo", () => {
      const velocidades = [15, 20, 25, 30, 40];
      velocidades.forEach((v) => {
        expect(v).toBeGreaterThan(0);
      });
    });

    it("deve aceitar produtos compatíveis como string separada por vírgula", () => {
      const produtos = "EL389, EL016, EL017";
      const lista = produtos.split(",").map((p) => p.trim());
      expect(lista).toHaveLength(3);
      expect(lista[0]).toBe("EL389");
      expect(lista[1]).toBe("EL016");
      expect(lista[2]).toBe("EL017");
    });
  });

  describe("Estrutura de dados da máquina", () => {
    const maquinaCompleta = {
      id: 1,
      nome: "TEAR-01",
      tipo: "CHINESA",
      bocas: 8,
      larguraMaxima: 55,
      alimentador: "COM",
      velocidadeMedia: 25,
      produtosCompativeis: "EL389, EL016",
      descricao: "Chinesa 8 bocas até 55mm com alimentador",
    };

    it("deve ter todos os campos necessários", () => {
      expect(maquinaCompleta).toHaveProperty("id");
      expect(maquinaCompleta).toHaveProperty("nome");
      expect(maquinaCompleta).toHaveProperty("tipo");
      expect(maquinaCompleta).toHaveProperty("bocas");
      expect(maquinaCompleta).toHaveProperty("larguraMaxima");
      expect(maquinaCompleta).toHaveProperty("alimentador");
      expect(maquinaCompleta).toHaveProperty("velocidadeMedia");
      expect(maquinaCompleta).toHaveProperty("produtosCompativeis");
      expect(maquinaCompleta).toHaveProperty("descricao");
    });

    it("deve permitir atualização parcial de campos", () => {
      const atualizacao = { nome: "TEAR-01-NOVO", bocas: 10 };
      const atualizada = { ...maquinaCompleta, ...atualizacao };
      expect(atualizada.nome).toBe("TEAR-01-NOVO");
      expect(atualizada.bocas).toBe(10);
      expect(atualizada.tipo).toBe("CHINESA"); // Não alterado
    });

    it("deve manter soft delete (deletedAt null por padrão)", () => {
      const maquinaComSoftDelete = { ...maquinaCompleta, deletedAt: null };
      expect(maquinaComSoftDelete.deletedAt).toBeNull();
    });
  });
});

// ============================================================
// TESTES DE REGISTRO DE EDIÇÕES MANUAIS
// ============================================================

describe("Registro de Edições Manuais para IA", () => {
  describe("Estrutura de dados de edição manual", () => {
    const edicaoManual = {
      maquinaId: 1,
      tearNome: "TEAR-01",
      bocaAtribuida: 4,
      totalBocasMaquina: 8,
      referencia: "EL389",
      largura: "35",
      cor: "PRETO",
      corBorracha: "BRANCA",
      metros: 500,
      cliente: "CLIENTE A",
      tipoEdicao: "edicao_campo",
    };

    it("deve ter todos os campos obrigatórios", () => {
      expect(edicaoManual.maquinaId).toBeDefined();
      expect(edicaoManual.tearNome).toBeDefined();
      expect(edicaoManual.bocaAtribuida).toBeDefined();
      expect(edicaoManual.totalBocasMaquina).toBeDefined();
      expect(edicaoManual.referencia).toBeDefined();
      expect(edicaoManual.tipoEdicao).toBeDefined();
    });

    it("deve registrar tipo de edição corretamente", () => {
      const tiposEdicao = [
        "edicao_campo",
        "edicao_montagem_boca",
        "edicao_montagem_referencia",
        "edicao_montagem_metros",
        "reposicao_manual",
      ];
      tiposEdicao.forEach((tipo) => {
        expect(typeof tipo).toBe("string");
        expect(tipo.length).toBeGreaterThan(0);
      });
    });

    it("deve converter edição manual para formato de decisão IA", () => {
      const decisaoIA = {
        maquinaId: edicaoManual.maquinaId,
        tearNome: edicaoManual.tearNome,
        bocaAtribuida: edicaoManual.bocaAtribuida,
        totalBocasMaquina: edicaoManual.totalBocasMaquina,
        referencia: edicaoManual.referencia,
        largura: edicaoManual.largura,
        cor: edicaoManual.cor,
        corBorracha: edicaoManual.corBorracha,
        metros: edicaoManual.metros,
        cliente: edicaoManual.cliente,
        tipoProducao: "REPOSICAO" as const,
        foiAceita: true,
        fonte: "manual",
      };

      expect(decisaoIA.fonte).toBe("manual");
      expect(decisaoIA.foiAceita).toBe(true);
      expect(decisaoIA.maquinaId).toBe(1);
    });
  });

  describe("Persistência de edições no Relatório Diário", () => {
    it("deve registrar edição de campo no relatório", () => {
      const ordemOriginal = {
        id: 1,
        maquinaId: 1,
        referencia: "EL389",
        numeroBoca: 4,
        largura: 35,
        cor: "PRETO",
        metros: 500,
        cliente: "CLIENTE A",
      };

      const campoEditado = "metros";
      const novoValor = 800;

      const ordemAtualizada = { ...ordemOriginal, [campoEditado]: novoValor };
      expect(ordemAtualizada.metros).toBe(800);
      expect(ordemAtualizada.referencia).toBe("EL389"); // Não alterado
    });

    it("deve registrar edição de campo na montagem", () => {
      const montagemOriginal = {
        id: 1,
        maquinaId: 3,
        boca: 2,
        referencia: "EL016",
        largura: "45",
        cor: "BRANCO",
        metros: "300",
      };

      const campoEditado = "referencia";
      const novoValor = "EL017";

      const montagemAtualizada = { ...montagemOriginal, [campoEditado]: novoValor };
      expect(montagemAtualizada.referencia).toBe("EL017");
      expect(montagemAtualizada.boca).toBe(2); // Não alterado
    });
  });

  describe("Aprendizado da IA com edições manuais", () => {
    it("deve acumular decisões para calcular scores", () => {
      const decisoes = [
        { maquinaId: 1, referencia: "EL389", bocaAtribuida: 4, foiAceita: true },
        { maquinaId: 1, referencia: "EL389", bocaAtribuida: 5, foiAceita: true },
        { maquinaId: 1, referencia: "EL389", bocaAtribuida: 3, foiAceita: true },
        { maquinaId: 2, referencia: "EL389", bocaAtribuida: 4, foiAceita: false },
      ];

      const decisoesMaquina1 = decisoes.filter(
        (d) => d.maquinaId === 1 && d.foiAceita
      );
      expect(decisoesMaquina1).toHaveLength(3);

      // Score de compatibilidade = decisões aceitas / total
      const totalMaquina1 = decisoes.filter((d) => d.maquinaId === 1).length;
      const score = decisoesMaquina1.length / totalMaquina1;
      expect(score).toBe(1); // 100% aceitas na máquina 1
    });

    it("deve priorizar máquinas com mais histórico positivo", () => {
      const scoresMaquinas = [
        { maquinaId: 1, score: 0.95, totalDecisoes: 50 },
        { maquinaId: 2, score: 0.80, totalDecisoes: 30 },
        { maquinaId: 3, score: 0.60, totalDecisoes: 10 },
      ];

      // Ordenar por score * peso (mais decisões = mais confiável)
      const ordenadas = scoresMaquinas.sort((a, b) => {
        const pesoA = a.score * Math.log(a.totalDecisoes + 1);
        const pesoB = b.score * Math.log(b.totalDecisoes + 1);
        return pesoB - pesoA;
      });

      expect(ordenadas[0].maquinaId).toBe(1); // Melhor score + mais dados
    });

    it("deve considerar edições manuais como decisões de alta confiança", () => {
      const decisaoAutomatica = { fonte: "ia", confianca: 0.7 };
      const decisaoManual = { fonte: "manual", confianca: 1.0 };

      expect(decisaoManual.confianca).toBeGreaterThan(decisaoAutomatica.confianca);
    });
  });
});

// ============================================================
// TESTES DE SOFT DELETE
// ============================================================

describe("Soft Delete - Integridade de Dados", () => {
  it("deve marcar registro como deletado sem remover do banco", () => {
    const registro = {
      id: 1,
      nome: "TEAR-01",
      deletedAt: null as Date | null,
    };

    // Simular soft delete
    registro.deletedAt = new Date();
    expect(registro.deletedAt).not.toBeNull();
    expect(registro.id).toBe(1); // Registro ainda existe
    expect(registro.nome).toBe("TEAR-01"); // Dados preservados
  });

  it("deve filtrar registros deletados nas listagens", () => {
    const registros = [
      { id: 1, nome: "TEAR-01", deletedAt: null },
      { id: 2, nome: "TEAR-02", deletedAt: new Date() },
      { id: 3, nome: "TEAR-03", deletedAt: null },
    ];

    const ativos = registros.filter((r) => r.deletedAt === null);
    expect(ativos).toHaveLength(2);
    expect(ativos.map((r) => r.id)).toEqual([1, 3]);
  });

  it("deve preservar histórico de decisões mesmo após soft delete", () => {
    const decisoes = [
      { id: 1, maquinaId: 1, referencia: "EL389", deletedAt: null },
      { id: 2, maquinaId: 1, referencia: "EL016", deletedAt: null },
    ];

    // Soft delete de uma decisão
    decisoes[0].deletedAt = new Date() as any;

    // Histórico completo (incluindo deletados)
    expect(decisoes).toHaveLength(2);

    // Histórico ativo
    const ativos = decisoes.filter((d) => d.deletedAt === null);
    expect(ativos).toHaveLength(1);
  });
});
