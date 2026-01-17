import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface PlanilhaHistorico {
  id: number;
  tipo: 'montagens' | 'relatorio' | 'prioridades';
  nomeArquivo: string;
  urlArquivo: string;
  dataGeracao: Date;
}

export default function PlanilhasWord() {
  const [abaAtiva, setAbaAtiva] = useState<'montagens' | 'relatorio' | 'prioridades'>('montagens');
  const [planilhas, setPlanilhas] = useState<Record<string, PlanilhaHistorico | null>>({
    montagens: null,
    relatorio: null,
    prioridades: null,
  });
  const [carregando, setCarregando] = useState(false);

  // Buscar planilhas mais recentes
  const { data: planilhasData, isLoading } = trpc.planilhas.listarRecentes.useQuery();

  useEffect(() => {
    if (planilhasData) {
      const mapa: Record<string, PlanilhaHistorico | null> = {
        montagens: null,
        relatorio: null,
        prioridades: null,
      };

      planilhasData.forEach((p: any) => {
        if (p.tipo === 'montagens' || p.tipo === 'relatorio' || p.tipo === 'prioridades') {
          mapa[p.tipo] = {
            id: p.id,
            tipo: p.tipo,
            nomeArquivo: p.nomeArquivo,
            urlArquivo: p.urlArquivo,
            dataGeracao: new Date(p.dataGeracao),
          };
        }
      });

      setPlanilhas(mapa);
    }
  }, [planilhasData]);

  const handleDownload = async (planilha: PlanilhaHistorico | null) => {
    if (!planilha) {
      toast.error('Nenhuma planilha disponível');
      return;
    }

    try {
      setCarregando(true);
      const response = await fetch(planilha.urlArquivo);
      const blob = await response.blob();

      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = planilha.nomeArquivo;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast.success('Planilha baixada com sucesso!');
    } catch (error) {
      console.error('Erro ao baixar planilha:', error);
      toast.error('Erro ao baixar planilha');
    } finally {
      setCarregando(false);
    }
  };

  const formatarData = (data: Date) => {
    return new Date(data).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTituloPlanilha = (tipo: string) => {
    switch (tipo) {
      case 'montagens':
        return 'Planilha de Montagens';
      case 'relatorio':
        return 'Relatório Diário';
      case 'prioridades':
        return 'Prioridades';
      default:
        return 'Planilha';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-mono font-bold mb-2">Planilhas em Word</h2>
        <p className="text-muted-foreground">
          Histórico das planilhas geradas em Word. Aqui você encontra as versões mais recentes de cada planilha.
        </p>
      </div>

      {/* Abas de Planilhas */}
      <div className="flex gap-2 border-b-2 border-border pb-4">
        {(['montagens', 'relatorio', 'prioridades'] as const).map((tipo) => (
          <button
            key={tipo}
            onClick={() => setAbaAtiva(tipo)}
            className={`px-4 py-2 font-mono font-bold transition-colors ${
              abaAtiva === tipo
                ? 'text-primary border-b-2 border-primary -mb-4 pb-4'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {getTituloPlanilha(tipo)}
          </button>
        ))}
      </div>

      {/* Conteúdo das Abas */}
      <div>
        {isLoading ? (
          <Card className="brutalist-card">
            <CardContent className="pt-6 flex items-center justify-center gap-2">
              <Loader2 className="h-5 w-5 animate-spin" />
              Carregando planilhas...
            </CardContent>
          </Card>
        ) : planilhas[abaAtiva] ? (
          <Card className="brutalist-card">
            <CardHeader>
              <CardTitle>{getTituloPlanilha(abaAtiva)}</CardTitle>
              <CardDescription>Versão mais recente disponível</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="border-2 border-border p-4 rounded-md space-y-3">
                <div>
                  <p className="text-sm font-mono font-bold text-muted-foreground">ARQUIVO</p>
                  <p className="text-lg font-mono">{planilhas[abaAtiva]!.nomeArquivo}</p>
                </div>
                <div>
                  <p className="text-sm font-mono font-bold text-muted-foreground">GERADA EM</p>
                  <p className="text-lg font-mono">{formatarData(planilhas[abaAtiva]!.dataGeracao)}</p>
                </div>
                <Button
                  onClick={() => handleDownload(planilhas[abaAtiva])}
                  disabled={carregando}
                  className="w-full mt-4"
                >
                  {carregando ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Baixando...
                    </>
                  ) : (
                    <>
                      <Download className="mr-2 h-4 w-4" />
                      Baixar Planilha
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="brutalist-card">
            <CardContent className="pt-6 text-center text-muted-foreground">
              <p>Nenhuma planilha {getTituloPlanilha(abaAtiva).toLowerCase()} gerada ainda.</p>
              <p className="text-sm mt-2">Clique em "Imprimir" em uma planilha para gerar a versão em Word.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
