import { describe, expect, it } from "vitest";
import { conferirFicha, consertarAcentos } from "./leituraFicha";

const base = {
  legivel: true, motivoIlegivel: null, referencia: "EL389", nome: "Elástico revestido 30 mm",
  metrosPorHora: 16, largura: 30, cor: "Preto", corBorracha: "Branca", observacoes: null, camposDuvidosos: [],
};

describe("conferirFicha", () => {
  it("devolve o produto lido, sem avisos, quando está tudo certo", () => {
    const r = conferirFicha(base, ["EL100"]);
    expect(r.legivel).toBe(true);
    expect(r.produto).toMatchObject({
      referencia: "EL389", nome: "Elástico revestido 30 mm", metrosPorHora: 16, largura: 30,
      cor: "Preto", corBorracha: "Branca", jaCadastrado: false, camposFaltando: [], avisos: [],
    });
  });

  it("avisa quando a referência já está no cadastro (ignorando traços e maiúsculas)", () => {
    const r = conferirFicha({ ...base, referencia: "el-389" }, ["EL389"]);
    expect(r.produto?.jaCadastrado).toBe(true);
    expect(r.produto?.avisos.join(" ")).toContain("Já existe");
  });

  it("lista os campos obrigatórios que não estavam na ficha, sem inventar valor", () => {
    const r = conferirFicha({ ...base, metrosPorHora: null, nome: null }, []);
    expect(r.produto?.metrosPorHora).toBeNull();
    expect(r.produto?.camposFaltando).toEqual(["Descrição", "Metros/Hora"]);
  });

  it("aceita número escrito à brasileira e descarta zero ou negativo", () => {
    expect(conferirFicha({ ...base, metrosPorHora: "16,5" }, []).produto?.metrosPorHora).toBe(16.5);
    expect(conferirFicha({ ...base, largura: 0 }, []).produto?.largura).toBeNull();
    expect(conferirFicha({ ...base, metrosPorHora: -3 }, []).produto?.metrosPorHora).toBeNull();
  });

  it("avisa sobre leitura incerta e valores fora do normal", () => {
    const r = conferirFicha({ ...base, metrosPorHora: 9000, largura: 3000, camposDuvidosos: ["largura"] }, []);
    const avisos = r.produto!.avisos.join(" | ");
    expect(avisos).toContain("Leitura incerta em: largura");
    expect(avisos).toContain("muito alta");
    expect(avisos).toContain("muito grande");
  });

  it("trata como ilegível quando não é ficha ou não veio nada de útil", () => {
    expect(conferirFicha({ ...base, legivel: false }, []).legivel).toBe(false);
    expect(conferirFicha(null, []).legivel).toBe(false);
    expect(conferirFicha({ ...base, referencia: null, nome: " ", metrosPorHora: null, largura: null }, []).legivel).toBe(false);
  });

  it("limpa caracteres estranhos e corta textos longos", () => {
    const r = conferirFicha({ ...base, nome: "  Elástico\n\trevestido  ", observacoes: "x".repeat(900) }, []);
    expect(r.produto?.nome).toBe("Elástico revestido");
    expect(r.produto?.observacoes?.length).toBe(500);
  });
});

describe("consertarAcentos", () => {
  it("recupera acentos que vieram com dois zeros a mais no escape", () => {
    const json = '{"t":"Composi\\u0000e7\\u0000e3o: 70% poli\\u0000e9ster"}';
    expect(JSON.parse(consertarAcentos(json)).t).toBe("Composição: 70% poliéster");
  });
  it("não mexe em texto normal", () => {
    const json = '{"t":"Elástico 30 mm \\u00e7"}';
    expect(JSON.parse(consertarAcentos(json)).t).toBe("Elástico 30 mm ç");
  });
});
