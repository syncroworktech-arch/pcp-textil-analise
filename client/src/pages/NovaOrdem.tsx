import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { getTodosTeares, getTearesCompatíveis, calcularTempoProducao, recomendarTear, produtos } from "@/data/teares";
import { useOrdens } from "@/contexts/OrdensContext";
import { AlertCircle, CheckCircle2, Clock, Lightbulb, Zap } from "lucide-react";
import { useState } from "react";

export default function NovaOrdem() {
  const { adicionarOrdem } = useOrdens();
  const [formData, setFormData] = useState({
    op: '',
    cliente: '',
    referencia: '',
    largura: '',
    cor: '',
    metros: '',
    dataEntrega: '',
    observacoes: '',
  });

  const [recomendacao, setRecomendacao] = useState<any>(null);
  const [erro, setErro] = useState('');
  const [ordemConfirmada, setOrdemConfirmada] = useState(false);

  const todasTeares = getTodosTeares();
  const produtoSelecionado = produtos[formData.referencia];

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setRecomendacao(null);
    setErro('');
  };

  const analisarOrdem = () => {
    setErro('');
    setRecomendacao(null);

    // Validações
    if (!formData.op || !formData.cliente || !formData.referencia || !formData.largura || !formData.cor || !formData.metros || !formData.dataEntrega) {
      setErro('Preencha todos os campos obrigatórios');
      return;
    }

    const metros = parseFloat(formData.metros);
    const largura = parseFloat(formData.largura);

    if (isNaN(metros) || metros <= 0) {
      setErro('Quantidade de metros inválida');
      return;
    }

    if (isNaN(largura) || largura <= 0) {
      setErro('Largura inválida');
      return;
    }

    // Buscar teares compatíveis
    const compatíveis = getTearesCompatíveis(formData.referencia, largura, formData.cor);

    if (compatíveis.length === 0) {
      setErro('Nenhuma máquina compatível encontrada para este produto');
      return;
    }

    // Recomendar tear
    const rec = recomendarTear(
      formData.referencia,
      largura,
      formData.cor,
      metros,
      new Date(formData.dataEntrega)
    );

    if (!rec) {
      setErro('Não foi possível gerar recomendação');
      return;
    }

    setRecomendacao({
      ...rec,
      compatíveis: compatíveis.length,
      tempoHoras: Math.ceil(rec.tempoMinutos / 60),
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="border-b-2 border-border pb-6">
          <h1 className="text-3xl font-mono font-bold tracking-tight">NOVA ORDEM DE PRODUÇÃO</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">
            LANÇAR PEDIDO E RECEBER RECOMENDAÇÃO AUTOMÁTICA DE TEAR
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Formulário */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="brutalist-card">
              <CardHeader>
                <CardTitle className="font-mono">DADOS DA ORDEM</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="font-mono font-bold text-sm">OP *</Label>
                    <Input
                      type="text"
                      placeholder="14980"
                      value={formData.op}
                      onChange={(e) => handleInputChange('op', e.target.value)}
                      className="brutalist-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-mono font-bold text-sm">CLIENTE *</Label>
                    <Input
                      type="text"
                      placeholder="USAFLEX"
                      value={formData.cliente}
                      onChange={(e) => handleInputChange('cliente', e.target.value)}
                      className="brutalist-input"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="font-mono font-bold text-sm">REFERÊNCIA DO PRODUTO *</Label>
                  <Select value={formData.referencia} onValueChange={(value) => handleInputChange('referencia', value)}>
                    <SelectTrigger className="brutalist-input">
                      <SelectValue placeholder="Selecione a referência" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(produtos).map(([ref, prod]) => (
                        <SelectItem key={ref} value={ref}>
                          {ref} - {prod.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {produtoSelecionado && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="font-mono font-bold text-sm">LARGURA (mm) *</Label>
                      <Select value={formData.largura} onValueChange={(value) => handleInputChange('largura', value)}>
                        <SelectTrigger className="brutalist-input">
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          {produtoSelecionado.larguras.map((larg) => (
                            <SelectItem key={larg} value={larg.toString()}>
                              {larg}mm
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label className="font-mono font-bold text-sm">COR *</Label>
                      <Select value={formData.cor} onValueChange={(value) => handleInputChange('cor', value)}>
                        <SelectTrigger className="brutalist-input">
                          <SelectValue placeholder="Selecione" />
                        </SelectTrigger>
                        <SelectContent>
                          {produtoSelecionado.cores.map((cor) => (
                            <SelectItem key={cor} value={cor}>
                              {cor}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="font-mono font-bold text-sm">QUANTIDADE (metros) *</Label>
                    <Input
                      type="number"
                      placeholder="500"
                      value={formData.metros}
                      onChange={(e) => handleInputChange('metros', e.target.value)}
                      className="brutalist-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-mono font-bold text-sm">DATA DE ENTREGA *</Label>
                    <Input
                      type="date"
                      value={formData.dataEntrega}
                      onChange={(e) => handleInputChange('dataEntrega', e.target.value)}
                      className="brutalist-input"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="font-mono font-bold text-sm">OBSERVAÇÕES</Label>
                  <Textarea
                    placeholder="Observações adicionais..."
                    value={formData.observacoes}
                    onChange={(e) => handleInputChange('observacoes', e.target.value)}
                    className="brutalist-input min-h-20"
                  />
                </div>

                <Button
                  onClick={analisarOrdem}
                  className="brutalist-btn w-full h-12 text-base font-mono font-bold"
                >
                  <Lightbulb className="mr-2 h-5 w-5" />
                  ANALISAR E RECOMENDAR TEAR
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Recomendação */}
          <div className="lg:col-span-1">
            {erro && (
              <Card className="brutalist-card border-red-300 bg-red-50 dark:bg-red-900/20">
                <CardContent className="pt-6">
                  <div className="flex gap-3">
                    <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-mono font-bold text-red-800 dark:text-red-300 text-sm">{erro}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {recomendacao && (
              <Card className="brutalist-card border-green-300 bg-green-50 dark:bg-green-900/20 sticky top-4">
                <CardHeader>
                  <CardTitle className="font-mono flex items-center gap-2 text-green-800 dark:text-green-300">
                    <CheckCircle2 className="h-5 w-5" />
                    RECOMENDAÇÃO IA
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="bg-white dark:bg-black/30 p-4 border-2 border-green-400 rounded-none">
                    <div className="text-xs font-mono text-muted-foreground mb-1">TEAR RECOMENDADO</div>
                    <div className="text-2xl font-mono font-bold text-primary">
                      {recomendacao.tear.id}
                    </div>
                    <div className="text-xs font-mono text-muted-foreground mt-2">
                      {recomendacao.tear.descricao}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="border-2 border-border p-3 bg-secondary/20">
                      <div className="text-xs font-mono text-muted-foreground">BOCAS</div>
                      <div className="text-xl font-mono font-bold">{recomendacao.bocasRecomendadas}</div>
                    </div>
                    <div className="border-2 border-border p-3 bg-secondary/20">
                      <div className="text-xs font-mono text-muted-foreground">TEMPO</div>
                      <div className="text-xl font-mono font-bold">{recomendacao.tempoHoras}h</div>
                    </div>
                  </div>

                  <div className="bg-blue-50 dark:bg-blue-900/20 p-3 border-l-4 border-blue-500">
                    <div className="text-xs font-mono font-bold text-blue-800 dark:text-blue-300 mb-1">
                      COMPATIBILIDADE
                    </div>
                    <div className="text-sm font-mono text-blue-700 dark:text-blue-400">
                      {recomendacao.compatíveis} tear(s) compatível(is) encontrado(s)
                    </div>
                  </div>

                  <div className="pt-4 border-t-2 border-border space-y-2">
                    <Button
                      className="brutalist-btn w-full h-10 text-sm"
                      onClick={() => {
                        if (recomendacao) {
                          const novaOrdem = {
                            op: formData.op,
                            cliente: formData.cliente,
                            referencia: formData.referencia,
                            largura: parseFloat(formData.largura),
                            cor: formData.cor,
                            metros: parseFloat(formData.metros),
                            dataEntrega: formData.dataEntrega,
                            tearAtribuido: recomendacao.tear.id,
                            bocasUtilizadas: recomendacao.bocasRecomendadas,
                            tempoProducaoMinutos: recomendacao.tempoMinutos,
                            status: 'AGUARDANDO' as const,
                            observacoes: formData.observacoes,
                            sequencia: 999,
                          };
                          adicionarOrdem(novaOrdem);
                          setOrdemConfirmada(true);
                          setTimeout(() => {
                            setFormData({ op: '', cliente: '', referencia: '', largura: '', cor: '', metros: '', dataEntrega: '', observacoes: '' });
                            setRecomendacao(null);
                            setOrdemConfirmada(false);
                          }, 2000);
                        }
                      }}
                    >
                      <Zap className="mr-2 h-4 w-4" />
                      CONFIRMAR PROGRAMAÇÃO
                    </Button>
                    <Button variant="outline" className="w-full h-10 text-sm border-border">
                      VISUALIZAR ALTERNATIVAS
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {ordemConfirmada && (
              <Card className="brutalist-card border-green-300 bg-green-50 dark:bg-green-900/20">
                <CardContent className="pt-6">
                  <div className="flex gap-3 items-center">
                    <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-400" />
                    <div>
                      <p className="font-mono font-bold text-green-800 dark:text-green-300">Ordem adicionada com sucesso!</p>
                      <p className="font-mono text-sm text-green-700 dark:text-green-400">A programação foi atualizada automaticamente</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {!recomendacao && !erro && !ordemConfirmada && (
              <Card className="brutalist-card">
                <CardContent className="pt-6">
                  <div className="text-center space-y-3">
                    <Lightbulb className="h-12 w-12 text-muted-foreground mx-auto opacity-50" />
                    <p className="font-mono text-sm text-muted-foreground">
                      Preencha os dados da ordem e clique em "Analisar" para receber a recomendação automática de tear
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
