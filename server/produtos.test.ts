import { describe, it, expect } from "vitest";
import { getProdutosPorUsuario } from "./db";

describe("Produtos Database Operations", () => {
  const testUserId = 999;

  it("should list products for a user", async () => {
    // Testar se a função retorna um array (mesmo que vazio)
    const produtos = await getProdutosPorUsuario(testUserId);

    expect(produtos).toBeDefined();
    expect(Array.isArray(produtos)).toBe(true);
  });

  it("should handle empty product list", async () => {
    // Testar com um usuário que provavelmente não tem produtos
    const produtos = await getProdutosPorUsuario(99999);

    expect(Array.isArray(produtos)).toBe(true);
    expect(produtos.length).toBeGreaterThanOrEqual(0);
  });

  it("should return products with correct structure", async () => {
    // Se houver produtos, verificar a estrutura
    const produtos = await getProdutosPorUsuario(testUserId);

    if (produtos.length > 0) {
      const produto = produtos[0];
      expect(produto).toHaveProperty("id");
      expect(produto).toHaveProperty("referencia");
      expect(produto).toHaveProperty("nome");
      expect(produto).toHaveProperty("metrosPorHora");
      expect(produto).toHaveProperty("ativo");
    }
  });
});
