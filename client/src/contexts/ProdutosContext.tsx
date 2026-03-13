import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { trpc } from '@/lib/trpc';

export interface Produto {
  id?: number;
  referencia: string;
  nome: string;
  larguras?: number[];
  cores?: string[];
  velocidadeProducao?: number;
  metrosPorHora?: string | number;
  largura?: string;
  cor?: string;
  corBorracha?: string;
}

interface ProdutosContextType {
  produtos: Record<string, Produto>;
  adicionarProduto: (produto: Produto) => void;
  adicionarLargura: (referencia: string, largura: number) => void;
  adicionarCor: (referencia: string, cor: string) => void;
  obterProduto: (referencia: string) => Produto | undefined;
  obterTodosProdutos: () => Produto[];
  carregando: boolean;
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
      metrosPorHora: '25',
    },
    'EL239': {
      referencia: 'EL239',
      nome: 'Elástico Revestido 30mm',
      larguras: [30],
      cores: ['WHISKY', 'BLUSH', 'TURMALINA', 'OCEANO', 'CAFÉ', 'PRETO'],
      velocidadeProducao: 28,
      metrosPorHora: '28',
    },
    'EL373': {
      referencia: 'EL373',
      nome: 'Elástico 7mm',
      larguras: [7],
      cores: ['PRATA', 'BRANCO', 'VELHO'],
      velocidadeProducao: 22,
      metrosPorHora: '22',
    },
  });

  const [carregando, setCarregando] = useState(true);
  const { data: produtosBD } = trpc.produtos.listar.useQuery();

  // Sincronizar produtos do banco de dados com o estado local
  useEffect(() => {
    if (produtosBD && Array.isArray(produtosBD)) {
      const produtosDoDb: Record<string, Produto> = {};
      
      produtosBD.forEach((prod: any) => {
        produtosDoDb[prod.referencia] = {
          id: prod.id,
          referencia: prod.referencia,
          nome: prod.nome,
          metrosPorHora: prod.metrosPorHora,
          largura: prod.largura,
          cor: prod.cor,
          velocidadeProducao: parseFloat(String(prod.metrosPorHora)) || 0,
          larguras: prod.largura ? [parseFloat(prod.largura)] : [],
          cores: prod.cor ? [prod.cor] : [],
        };
      });

      // Mesclar com produtos padrão
      setProdutos((prev) => ({
        ...prev,
        ...produtosDoDb,
      }));
      setCarregando(false);
    }
  }, [produtosBD]);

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
      
      const larguras = produto.larguras || [];
      if (larguras.includes(largura)) return prev;
      
      return {
        ...prev,
        [referencia]: {
          ...produto,
          larguras: [...larguras, largura].sort((a, b) => a - b),
        },
      };
    });
  }, []);

  const adicionarCor = useCallback((referencia: string, cor: string) => {
    setProdutos((prev) => {
      const produto = prev[referencia];
      if (!produto) return prev;
      
      const cores = produto.cores || [];
      if (cores.includes(cor)) return prev;
      
      return {
        ...prev,
        [referencia]: {
          ...produto,
          cores: [...cores, cor].sort(),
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
    carregando,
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
