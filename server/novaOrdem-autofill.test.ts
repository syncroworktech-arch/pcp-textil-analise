import { describe, it, expect } from "vitest";
import { criarProduto, getProdutosPorUsuario } from "./db";
import { InsertProduto } from "../drizzle/schema";

describe("Nova Ordem - Auto-fill Fields", () => {
  const testUserId = 666;

  it("should provide all fields for auto-fill when selecting EL product", async () => {
    const produtoData: InsertProduto = {
      userId: testUserId,
      referencia: "EL389",
      nome: "Elástico Revestido 30mm",
      metrosPorHora: "25",
      largura: "30",
      cor: "Turmalina",
      corBorracha: "Branco",
      ativo: true,
    };

    await criarProduto(produtoData);
    const produtos = await getProdutosPorUsuario(testUserId);

    const produto = produtos.find((p: any) => p.referencia === "EL389");
    expect(produto).toBeDefined();
    
    // Verificar que todos os campos necessários estão disponíveis para auto-fill
    expect(produto?.largura).toBe("30");
    expect(produto?.cor).toBe("Turmalina");
    expect(produto?.corBorracha).toBe("Branco");
    expect(produto?.metrosPorHora).toBe("25");
  });

  it("should provide fields for non-EL products without corBorracha", async () => {
    const produtoData: InsertProduto = {
      userId: testUserId,
      referencia: "TX200",
      nome: "Produto Têxtil",
      metrosPorHora: "18",
      largura: "50",
      cor: "Azul",
      ativo: true,
    };

    await criarProduto(produtoData);
    const produtos = await getProdutosPorUsuario(testUserId);

    const produto = produtos.find((p: any) => p.referencia === "TX200");
    expect(produto).toBeDefined();
    
    expect(produto?.largura).toBe("50");
    expect(produto?.cor).toBe("Azul");
    expect(produto?.corBorracha).toBeNull();
  });

  it("should auto-fill with correct data from multiple EL products", async () => {
    const multiTestUserId = 555;
    const produtos_data = [
      {
        userId: multiTestUserId,
        referencia: "EL389",
        nome: "Elástico 389",
        metrosPorHora: "25",
        largura: "30",
        cor: "Preto",
        corBorracha: "Branco",
        ativo: true,
      },
      {
        userId: multiTestUserId,
        referencia: "EL239",
        nome: "Elástico 239",
        metrosPorHora: "28",
        largura: "30",
        cor: "Whisky",
        corBorracha: "Preto",
        ativo: true,
      },
      {
        userId: multiTestUserId,
        referencia: "EL373",
        nome: "Elástico 373",
        metrosPorHora: "22",
        largura: "7",
        cor: "Prata",
        corBorracha: "Vermelho",
        ativo: true,
      },
    ];

    for (const prod of produtos_data) {
      await criarProduto(prod as InsertProduto);
    }

    const produtos = await getProdutosPorUsuario(multiTestUserId);

    // Verificar EL389
    const el389 = produtos.find((p: any) => p.referencia === "EL389");
    expect(el389?.largura).toBe("30");
    expect(el389?.cor).toBe("Preto");
    expect(el389?.corBorracha).toBe("Branco");

    // Verificar EL239
    const el239 = produtos.find((p: any) => p.referencia === "EL239");
    expect(el239?.largura).toBe("30");
    expect(el239?.cor).toBe("Whisky");
    expect(el239?.corBorracha).toBe("Preto");

    // Verificar EL373
    const el373 = produtos.find((p: any) => p.referencia === "EL373");
    expect(el373?.largura).toBe("7");
    expect(el373?.cor).toBe("Prata");
    expect(el373?.corBorracha).toBe("Vermelho");
  });

  it("should handle null largura and cor gracefully", async () => {
    const produtoData: InsertProduto = {
      userId: testUserId,
      referencia: "EL999",
      nome: "Elástico Mínimo",
      metrosPorHora: "20",
      ativo: true,
    };

    await criarProduto(produtoData);
    const produtos = await getProdutosPorUsuario(testUserId);

    const produto = produtos.find((p: any) => p.referencia === "EL999");
    expect(produto).toBeDefined();
    
    // Campos opcionais devem ser null, não undefined
    expect(produto?.largura).toBeNull();
    expect(produto?.cor).toBeNull();
    expect(produto?.corBorracha).toBeNull();
  });

  it("should preserve data integrity during auto-fill simulation", async () => {
    const produtoData: InsertProduto = {
      userId: testUserId,
      referencia: "EL500",
      nome: "Elástico Premium",
      metrosPorHora: "30",
      largura: "40",
      cor: "Ouro",
      corBorracha: "Prata",
      descricao: "Produto premium com características especiais",
      ativo: true,
    };

    await criarProduto(produtoData);
    const produtos = await getProdutosPorUsuario(testUserId);

    const produto = produtos.find((p: any) => p.referencia === "EL500");
    
    // Simular auto-fill em Nova Ordem
    const formDataAfterAutoFill = {
      referencia: produto?.referencia,
      largura: produto?.largura,
      cor: produto?.cor,
      corBorracha: produto?.corBorracha,
      metrosPorHora: produto?.metrosPorHora,
    };

    expect(formDataAfterAutoFill.referencia).toBe("EL500");
    expect(formDataAfterAutoFill.largura).toBe("40");
    expect(formDataAfterAutoFill.cor).toBe("Ouro");
    expect(formDataAfterAutoFill.corBorracha).toBe("Prata");
    expect(formDataAfterAutoFill.metrosPorHora).toBe("30");
  });
});
