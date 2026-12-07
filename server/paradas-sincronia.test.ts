import { describe, it, expect } from "vitest";
import { decidirParadasAutomaticas, PARADA_AUTOMATICA } from "./paradas-sincronia";

const maquinas = [{ id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }];

describe("paradas automáticas acompanham a produção", () => {
  it("tear com ordem em produção não fica parado; sem ordem em produção fica", () => {
    const ordens = [
      { maquinaId: 1, status: "EM PRODUÇÃO" },
      { maquinaId: 2, status: "AGUARDANDO" },
      { maquinaId: 3, status: "EM PRODUÇÃO" },
    ];
    const paradas = [
      { id: 10, maquinaId: 1, motivo: PARADA_AUTOMATICA, fim: null },          // produzindo: encerra
      { id: 11, maquinaId: 3, motivo: "Falta de fio", fim: null },             // manual: não mexe
      { id: 12, maquinaId: 2, motivo: PARADA_AUTOMATICA, fim: new Date() },    // já encerrada
    ];
    const r = decidirParadasAutomaticas(maquinas, ordens, paradas);
    expect(r.fechar).toEqual([10]);
    expect(r.abrir.sort()).toEqual([2, 4]);
  });

  it("não duplica parada aberta nem abre em tear desativado", () => {
    const paradas = [
      { id: 20, maquinaId: 1, motivo: PARADA_AUTOMATICA, fim: null },
      { id: 21, maquinaId: 1, motivo: PARADA_AUTOMATICA, fim: null },
      { id: 22, maquinaId: 2, motivo: "Quebra", fim: null },
    ];
    const r = decidirParadasAutomaticas([{ id: 1 }, { id: 2 }, { id: 3, ativa: false }], [], paradas);
    expect(r.abrir).toEqual([]);
    expect(r.fechar).toEqual([21]);
  });
});
