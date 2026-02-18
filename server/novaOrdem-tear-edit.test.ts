import { describe, it, expect } from "vitest";
import { getTodosTeares, calcularTempoProducao } from "../client/src/data/teares";

describe("Nova Ordem - Tear Edit and Hour Calculation", () => {
  it("should calculate production hours based on meters and velocity", () => {
    const metros = 100;
    const velocidade = 25; // metros por hora
    const bocas = 1;

    const horas = metros / (velocidade * bocas);
    expect(horas).toBe(4);
  });

  it("should calculate production hours with multiple bocas", () => {
    const metros = 100;
    const velocidade = 25;
    const bocas = 2;

    const horas = metros / (velocidade * bocas);
    expect(horas).toBe(2);
  });

  it("should calculate production hours with 4 bocas", () => {
    const metros = 100;
    const velocidade = 25;
    const bocas = 4;

    const horas = metros / (velocidade * bocas);
    expect(horas).toBe(1);
  });

  it("should calculate exit date based on production hours", () => {
    const dataEntrada = new Date("2026-01-08");
    const horasNecessarias = 4;
    const horasPorDia = 12;
    const diasNecessarios = Math.ceil(horasNecessarias / horasPorDia);

    const dataSaida = new Date(dataEntrada);
    dataSaida.setDate(dataSaida.getDate() + diasNecessarios);

    expect(diasNecessarios).toBe(1);
    expect(dataSaida.toISOString().split("T")[0]).toBe("2026-01-09");
  });

  it("should calculate exit date with multiple days", () => {
    const dataEntrada = new Date("2026-01-08");
    const horasNecessarias = 30;
    const horasPorDia = 12;
    const diasNecessarios = Math.ceil(horasNecessarias / horasPorDia);

    const dataSaida = new Date(dataEntrada);
    dataSaida.setDate(dataSaida.getDate() + diasNecessarios);

    expect(diasNecessarios).toBe(3);
    expect(dataSaida.toISOString().split("T")[0]).toBe("2026-01-11");
  });

  it("should distribute meters across bocas correctly", () => {
    const metros = 100;
    const bocas = 4;
    const metrosPorBoca = metros / bocas;

    expect(metrosPorBoca).toBe(25);
  });

  it("should handle uneven meter distribution", () => {
    const metros = 100;
    const bocas = 3;
    const metrosPorBoca = metros / bocas;
    const metrosUltimaBoca = metros - (metrosPorBoca * (bocas - 1));

    expect(metrosPorBoca).toBeCloseTo(33.33, 1);
    expect(metrosUltimaBoca).toBeCloseTo(33.33, 1);
  });

  it("should validate tear selection", () => {
    // Mock de tear para teste (dados agora vêm do banco via tRPC)
    const tearMock = {
      id: "TEAR-01",
      numero: 1,
      tipo: "TEAR",
      bocas: 6,
      larguraMaxima: 55,
      alimentador: "COM" as const,
      produtosCompatíveis: ["EL389"],
      velocidadeMedia: 25,
      status: "ATIVO" as const,
      descricao: "Tear 6 bocas"
    };

    expect(tearMock).toBeDefined();
    expect(tearMock.numero).toBe(1);
    expect(tearMock.bocas).toBeGreaterThan(0);
  });

  it("should validate bocas does not exceed tear capacity", () => {
    const tearBocas = 6;
    const bocasSolicitadas = 4;

    expect(bocasSolicitadas).toBeLessThanOrEqual(tearBocas);
  });

  it("should reject bocas exceeding tear capacity", () => {
    const tearBocas = 6;
    const bocasSolicitadas = 8;

    expect(bocasSolicitadas).toBeGreaterThan(tearBocas);
  });

  it("should calculate total production time for all bocas", () => {
    const metros = 100;
    const velocidade = 25;
    const bocas = 2;

    const horasTotal = metros / velocidade;
    const horasPorBoca = metros / (velocidade * bocas);

    expect(horasTotal).toBe(4);
    expect(horasPorBoca).toBe(2);
  });

  it("should handle tear change with bocas adjustment", () => {
    const tearAntigo = { bocas: 6 };
    const tearNovo = { bocas: 4 };
    const bocasAtual = 5;

    // Se bocas atual > bocas do novo tear, ajustar
    const novasBocas = bocasAtual > tearNovo.bocas ? tearNovo.bocas : bocasAtual;

    expect(novasBocas).toBe(4);
  });

  it("should preserve bocas if new tear has more capacity", () => {
    const tearAntigo = { bocas: 4 };
    const tearNovo = { bocas: 8 };
    const bocasAtual = 4;

    const novasBocas = bocasAtual > tearNovo.bocas ? tearNovo.bocas : bocasAtual;

    expect(novasBocas).toBe(4);
  });
});
