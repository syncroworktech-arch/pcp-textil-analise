import { describe, it, expect } from "vitest";
import { ordenarMontagens } from "../client/src/pages/Montagens";

const linha = (maquinaId: number, op: string, referencia: string, prioridade: string, boca: number) =>
  ({ maquinaId, op, referencia, prioridade, boca });

describe("ordem das linhas na planilha de montagens", () => {
  it("mantém cada OP junta e põe em cima a de maior prioridade", () => {
    const r = ordenarMontagens([
      linha(1, "100", "A", "3°", 1),
      linha(1, "200", "B", "1°", 2),
      linha(1, "100", "A", "3°", 3),
      linha(1, "200", "B", "1°", 4),
    ]);
    expect(r.map(m => `${m.op}/${m.boca}`)).toEqual(["200/2", "200/4", "100/1", "100/3"]);
  });

  it("usa a prioridade mais alta do bloco e não mistura teares", () => {
    const r = ordenarMontagens([
      linha(2, "300", "C", "1°", 1),
      linha(1, "100", "A", "4°", 1),
      linha(1, "200", "B", "4°", 2),
      linha(1, "100", "A", "2°", 3),
    ]);
    expect(r.map(m => `${m.maquinaId}:${m.op}/${m.boca}`)).toEqual(["1:100/1", "1:100/3", "1:200/2", "2:300/1"]);
  });

  it("trata a OP duplicada (-DUP) como a mesma OP", () => {
    const r = ordenarMontagens([
      linha(1, "55998", "EL373", "2°", 5),
      linha(1, "777", "X", "1°", 6),
      linha(1, "55998-DUP", "EL373", "4°", 7),
    ]);
    expect(r.map(m => m.op)).toEqual(["777", "55998", "55998-DUP"]);
  });
});
