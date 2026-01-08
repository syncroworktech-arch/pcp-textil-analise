import { describe, it, expect } from "vitest";
import { criarProduto, getProdutosPorUsuario } from "./db";
import { InsertProduto } from "../drizzle/schema";

describe("Cor da Borracha - Produtos EL", () => {
  const testUserId = 777;

  it("should save corBorracha for EL products", async () => {
    const produtoData: InsertProduto = {
      userId: testUserId,
      referencia: "EL389",
      nome: "Elástico com Borracha",
      metrosPorHora: "25",
      cor: "Preto",
      corBorracha: "Branco",
      ativo: true,
    };

    await criarProduto(produtoData);
    const produtos = await getProdutosPorUsuario(testUserId);

    const produto = produtos.find((p: any) => p.referencia === "EL389");
    expect(produto).toBeDefined();
    expect(produto?.corBorracha).toBe("Branco");
    expect(produto?.cor).toBe("Preto");
  });

  it("should allow corBorracha for non-EL products", async () => {
    const produtoData: InsertProduto = {
      userId: testUserId,
      referencia: "TX200",
      nome: "Produto Têxtil",
      metrosPorHora: "18",
      cor: "Azul",
      corBorracha: "Vermelho",
      ativo: true,
    };

    await criarProduto(produtoData);
    const produtos = await getProdutosPorUsuario(testUserId);

    const produto = produtos.find((p: any) => p.referencia === "TX200");
    expect(produto).toBeDefined();
    expect(produto?.corBorracha).toBe("Vermelho");
  });

  it("should handle EL product without corBorracha", async () => {
    const produtoData: InsertProduto = {
      userId: testUserId,
      referencia: "EL239",
      nome: "Elástico sem Borracha",
      metrosPorHora: "28",
      cor: "Turmalina",
      ativo: true,
    };

    await criarProduto(produtoData);
    const produtos = await getProdutosPorUsuario(testUserId);

    const produto = produtos.find((p: any) => p.referencia === "EL239");
    expect(produto).toBeDefined();
    expect(produto?.corBorracha).toBeNull();
    expect(produto?.cor).toBe("Turmalina");
  });

  it("should preserve corBorracha with different colors", async () => {
    const cores = ["Preto", "Branco", "Vermelho", "Azul", "Verde"];
    
    for (let i = 0; i < cores.length; i++) {
      const produtoData: InsertProduto = {
        userId: testUserId,
        referencia: `EL-COR-${i}`,
        nome: `Elástico Cor ${i}`,
        metrosPorHora: "20",
        corBorracha: cores[i],
        ativo: true,
      };

      await criarProduto(produtoData);
    }

    const produtos = await getProdutosPorUsuario(testUserId);
    
    for (let i = 0; i < cores.length; i++) {
      const produto = produtos.find((p: any) => p.referencia === `EL-COR-${i}`);
      expect(produto?.corBorracha).toBe(cores[i]);
    }
  });
});
