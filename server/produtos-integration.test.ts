import { describe, it, expect } from "vitest";
import { criarProduto, getProdutosPorUsuario } from "./db";
import { InsertProduto } from "../drizzle/schema";

describe("Produtos Integration Tests", () => {
  const testUserId = 888;

  it("should create and list products for user", async () => {
    // 1. Criar um novo produto
    const produtoData: InsertProduto = {
      userId: testUserId,
      referencia: "INTEGRATION-TEST",
      nome: "Produto de Teste de Integração",
      metrosPorHora: "20",
      largura: "50",
      cor: "Vermelho",
      descricao: "Teste de integração completo",
      ativo: true,
    };

    await criarProduto(produtoData);

    // 2. Listar produtos do usuário
    const produtosListados = await getProdutosPorUsuario(testUserId);
    expect(Array.isArray(produtosListados)).toBe(true);
    expect(produtosListados.length).toBeGreaterThanOrEqual(1);

    // 3. Verificar se o produto foi adicionado à lista
    const produtoNaLista = produtosListados.find(
      (p: any) => p.referencia === "INTEGRATION-TEST"
    );
    expect(produtoNaLista).toBeDefined();
    expect(produtoNaLista?.nome).toBe("Produto de Teste de Integração");
    expect(produtoNaLista?.metrosPorHora).toBe("20");
    expect(produtoNaLista?.largura).toBe("50");
    expect(produtoNaLista?.cor).toBe("Vermelho");
  });

  it("should handle multiple products for same user", async () => {
    // Criar múltiplos produtos
    const produtos = [
      {
        userId: testUserId,
        referencia: "MULTI-01",
        nome: "Produto 1",
        metrosPorHora: "15",
        ativo: true,
      },
      {
        userId: testUserId,
        referencia: "MULTI-02",
        nome: "Produto 2",
        metrosPorHora: "25",
        ativo: true,
      },
      {
        userId: testUserId,
        referencia: "MULTI-03",
        nome: "Produto 3",
        metrosPorHora: "30",
        ativo: true,
      },
    ];

    for (const prod of produtos) {
      await criarProduto(prod as InsertProduto);
    }

    // Listar todos os produtos do usuário
    const listados = await getProdutosPorUsuario(testUserId);
    expect(listados.length).toBeGreaterThanOrEqual(3);

    // Verificar se todos foram criados
    const refs = listados.map((p: any) => p.referencia);
    expect(refs).toContain("MULTI-01");
    expect(refs).toContain("MULTI-02");
    expect(refs).toContain("MULTI-03");
  });

  it("should preserve metrosPorHora as string", async () => {
    const produtoData: InsertProduto = {
      userId: testUserId,
      referencia: "STRING-PRESERVE",
      nome: "Teste String Preserve",
      metrosPorHora: "18.75",
      ativo: true,
    };

    await criarProduto(produtoData);
    const produtos = await getProdutosPorUsuario(testUserId);
    
    const produto = produtos.find((p: any) => p.referencia === "STRING-PRESERVE");
    expect(produto).toBeDefined();
    expect(produto?.metrosPorHora).toBe("18.75");
    expect(typeof produto?.metrosPorHora).toBe("string");
  });

  it("should handle products with optional fields", async () => {
    const produtoData: InsertProduto = {
      userId: testUserId,
      referencia: "MINIMAL-PRODUCT",
      nome: "Produto Mínimo",
      metrosPorHora: "10",
      ativo: true,
      // Sem largura, cor, descricao
    };

    await criarProduto(produtoData);
    const produtos = await getProdutosPorUsuario(testUserId);
    
    const produto = produtos.find((p: any) => p.referencia === "MINIMAL-PRODUCT");
    expect(produto).toBeDefined();
    expect(produto?.nome).toBe("Produto Mínimo");
    expect(produto?.metrosPorHora).toBe("10");
    expect(produto?.largura).toBeNull();
    expect(produto?.cor).toBeNull();
  });
});
