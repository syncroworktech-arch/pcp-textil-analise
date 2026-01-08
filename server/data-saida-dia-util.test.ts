import { describe, it, expect } from "vitest";

describe("Cálculo de Data de Saída com 1 Dia Útil", () => {
  function obterProximoDiaUtil(data: Date): Date {
    const novaData = new Date(data);
    novaData.setDate(novaData.getDate() + 1);
    
    const dia = novaData.getDay();
    if (dia === 6) {
      novaData.setDate(novaData.getDate() + 2);
    } else if (dia === 0) {
      novaData.setDate(novaData.getDate() + 1);
    }
    
    return novaData;
  }

  function calcularDataSaidaComDiaUtil(dataEntrada: string, diasProducao: number): string {
    const data = new Date(dataEntrada);
    data.setDate(data.getDate() + diasProducao);
    const dataSaida = obterProximoDiaUtil(data);
    return dataSaida.toISOString().split('T')[0];
  }

  function calcularDataSaidaPorHoras(
    dataEntrada: string,
    horasProducao: number,
    horasPorDia: number = 12
  ): string {
    const diasNecessarios = Math.ceil(horasProducao / horasPorDia);
    return calcularDataSaidaComDiaUtil(dataEntrada, diasNecessarios);
  }

  it("should add 1 business day to production date", () => {
    const dataSaida = calcularDataSaidaComDiaUtil("2026-01-08", 0);
    expect(dataSaida).toBe("2026-01-09");
  });

  it("should calculate for 12 hours production", () => {
    const dataSaida = calcularDataSaidaPorHoras("2026-01-08", 12, 12);
    expect(dataSaida).toBe("2026-01-10");
  });

  it("should calculate for 24 hours production", () => {
    const dataSaida = calcularDataSaidaPorHoras("2026-01-08", 24, 12);
    expect(dataSaida).toBe("2026-01-13");
  });

  it("should calculate for 250 meters at 30m/h with 4 bocas", () => {
    const horasProducao = 250 / (30 * 4);
    const dataSaida = calcularDataSaidaPorHoras("2026-01-08", horasProducao, 12);
    expect(dataSaida).toBe("2026-01-10");
  });

  it("should calculate for 1000 meters at 50m/h with 2 bocas", () => {
    const horasProducao = 1000 / (50 * 2);
    const dataSaida = calcularDataSaidaPorHoras("2026-01-08", horasProducao, 12);
    expect(dataSaida).toBe("2026-01-10");
  });

  it("should always add at least 1 business day", () => {
    const dataSaida = calcularDataSaidaPorHoras("2026-01-08", 0, 12);
    expect(dataSaida).toBe("2026-01-09");
  });

  it("should handle dates correctly", () => {
    const dataSaida = calcularDataSaidaComDiaUtil("2026-01-08", 1);
    expect(dataSaida).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("should return future date", () => {
    const dataSaida = calcularDataSaidaComDiaUtil("2026-01-08", 0);
    const dataEntrada = new Date("2026-01-08");
    const dataSaidaObj = new Date(dataSaida);
    expect(dataSaidaObj.getTime()).toBeGreaterThan(dataEntrada.getTime());
  });
});
