import React, { createContext, useContext, useState, useCallback } from 'react';

export interface Produto {
  referencia: string;
  nome: string;
  larguras: number[];
  cores: string[];
  velocidadeProducao: number;
}

interface ProdutosContextType {
  produtos: Record<string, Produto>;
  adicionarProduto: (produto: Produto) => void;
  adicionarLargura: (referencia: string, largura: number) => void;
  adicionarCor: (referencia: string, cor: string) => void;
  obterProduto: (referencia: string) => Produto | undefined;
  obterTodosProdutos: () => Produto[];
}

const ProdutosContext = createContext<ProdutosContextType | undefined>(undefined);

export function ProdutosProvider({ children }: { children: React.ReactNode }) {
  const [produtos, setProdutos] = useState<Record<string, Produto>>({
    'EL389': {
      referencia: 'EL389',
      nome: 'Elástico Revestido 30mm',
      larguras: [30],
      cores: ['TURMALINA', 'PRETO', 'SIENNA', 'BAUNILHA', 'BRANCO', 'WHISKY', 'BLUSH'],
      velocidadeProducao: 25,
    },
    'EL239': {
      referencia: 'EL239',
      nome: 'Elástico Revestido 30mm',
      larguras: [30],
      cores: ['WHISKY', 'BLUSH', 'TURMALINA', 'OCEANO', 'CAFÉ', 'PRETO'],
      velocidadeProducao: 28,
    },
    'EL373': {
      referencia: 'EL373',
      nome: 'Elástico 7mm',
      larguras: [7],
      cores: ['PRATA', 'BRANCO', 'VELHO'],
      velocidadeProducao: 22,
    },
  });

  const adicionarProduto = useCallback((produto: Produto) => {
    setProdutos((prev) => ({
      ...prev,
      [produto.referencia]: produto,
    }));
  }, []);

  const adicionarLargura = useCallback((referencia: string, largura: number) => {
    setProdutos((prev) => {
      const produto = prev[referencia];
      if (!produto) return prev;
      
      if (produto.larguras.includes(largura)) return prev;
      
      return {
        ...prev,
        [referencia]: {
          ...produto,
          larguras: [...produto.larguras, largura].sort((a, b) => a - b),
        },
      };
    });
  }, []);

  const adicionarCor = useCallback((referencia: string, cor: string) => {
    setProdutos((prev) => {
      const produto = prev[referencia];
      if (!produto) return prev;
      
      if (produto.cores.includes(cor)) return prev;
      
      return {
        ...prev,
        [referencia]: {
          ...produto,
          cores: [...produto.cores, cor].sort(),
        },
      };
    });
  }, []);

  const obterProduto = useCallback((referencia: string) => {
    return produtos[referencia];
  }, [produtos]);

  const obterTodosProdutos = useCallback(() => {
    return Object.values(produtos);
  }, [produtos]);

  const value: ProdutosContextType = {
    produtos,
    adicionarProduto,
    adicionarLargura,
    adicionarCor,
    obterProduto,
    obterTodosProdutos,
  };

  return (
    <ProdutosContext.Provider value={value}>
      {children}
    </ProdutosContext.Provider>
  );
}

export function useProdutos() {
  const context = useContext(ProdutosContext);
  if (!context) {
    throw new Error('useProdutos deve ser usado dentro de ProdutosProvider');
  }
  return context;
}
