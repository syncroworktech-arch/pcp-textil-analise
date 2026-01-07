import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useOrdens } from "@/contexts/OrdensContext";
import { useProdutos } from "@/contexts/ProdutosContext";
import { getTodosTeares, getTearesCompatíveis, calcularTempoProducao, recomendarTear } from "@/data/teares";
import { AlertCircle, CheckCircle2, Clock, Plus, Zap } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { calcularDistribuicaoBocas } from "@/lib/bocasDistribution";

export default function NovaOrdem() {
  const { adicionarOrdem } = useOrdens();
  const { produtos, obterProduto, adicionarProduto, adicionarLargura, adicionarCor } = useProdutos();
  
  const [formData, setFormData] = useState({
    op: '',
    cliente: '',
    referencia: '',
    largura: '',
    cor: '',
    metros: '',
    dataEntrada: '',
    dataEntrega: '',
    observacoes: '',
  });

  const [dataSaidaCalculada, setDataSaidaCalculada] = useState<string>('');
  const [recomendacao, setRecomendacao] = useState<any>(null);
  const [erro, setErro] = useState('');
  const [ordemConfirmada, setOrdemConfirmada] = useState(false);
  
  // Estados para adicionar novos produtos
  const [novoReferencia, setNovoReferencia] = useState('');
  const [novoNome, setNovoNome] = useState('');
  const [novaVelocidade, setNovaVelocidade] = useState('');
  const [novaLargura, setNovaLargura] = useState('');
  const [novaCor, setNovaCor] = useState('');
  const [novaCorBorracha, setNovaCorBorracha] = useState('');
  
  // Estados para editar recomendação
  const [tearEditado, setTearEditado] = useState<string | null>(null);
  const [bocasEditadas, setBocasEditadas] = useState<number | null>(null);

  const todasTeares = getTodosTeares();
  const produtoSelecionado = produtos[formData.referencia];

  // Calcular data de saída quando data de entrada, metros ou bocas mudam
  useEffect(() => {
    if (formData.dataEntrada && formData.metros && bocasEditadas && formData.referencia) {
      const produto = obterProduto(formData.referencia);
      if (produto) {
        const metrosPorBoca = parseFloat(formData.metros) / bocasEditadas;
        const horasProducao = metrosPorBoca / produto.velocidadeProducao;
        const diasProducao = Math.ceil(horasProducao / 12);
        
        const dataEntradaObj = new Date(formData.dataEntrada);
        dataEntradaObj.setDate(dataEntradaObj.getDate() + diasProducao);
        const dataSaida = dataEntradaObj.toISOString().split('T')[0];
        
        setDataSaidaCalculada(dataSaida);
      }
    }
  }, [formData.dataEntrada, formData.metros, bocasEditadas, formData.referencia, obterProduto]);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErro('');
  };

  const adicionarNovoProduto = () => {
    if (!novoReferencia || !novoNome || !novaVelocidade) {
      toast.error('Preencha referência, nome e velocidade');
      return;
    }

    const novoProduto = {
      referencia: novoReferencia,
      nome: novoNome,
      larguras: novaLargura ? [parseFloat(novaLargura)] : [],
      cores: novaCor ? [novaCor] : [],
      velocidadeProducao: parseFloat(novaVelocidade),
      corBorracha: novoReferencia.startsWith('EL') ? novaCorBorracha : undefined,
    };

    adicionarProduto(novoProduto);
    toast.success(`Produto ${novoReferencia} adicionado!`);
    
    setNovoReferencia('');
    setNovoNome('');
    setNovaVelocidade('');
    setNovaLargura('');
    setNovaCor('');
    setNovaCorBorracha('');
  };

  const analisarOrdem = () => {
    if (!formData.op || !formData.cliente || !formData.referencia || !formData.largura || !formData.cor || !formData.metros || !formData.dataEntrada || !formData.dataEntrega) {
      setErro('Preencha todos os campos obrigatórios');
      return;
    }

    const produto = obterProduto(formData.referencia);
    if (!produto) {
      setErro('Produto não encontrado');
      return;
    }

    const dataEntrega = new Date(formData.dataEntrega);
    const recomendacaoIA = recomendarTear(
      formData.referencia,
      parseFloat(formData.largura),
      formData.cor,
      parseFloat(formData.metros),
      dataEntrega
    );

    if (!recomendacaoIA) {
      setErro('Nenhum tear compatível encontrado para este produto');
      return;
    }

    setRecomendacao(recomendacaoIA);
    setTearEditado(recomendacaoIA.tear.id);
    setBocasEditadas(recomendacaoIA.bocasRecomendadas);
    setErro('');
  };

  const confirmarProgramacao = () => {
    if (!recomendacao || !tearEditado || !bocasEditadas) {
      toast.error('Erro ao confirmar programação');
      return;
    }

    // Calcular distribuição de bocas do meio para fora
    const bocasDistribuidas = calcularDistribuicaoBocas(
      recomendacao.tear.bocas,
      bocasEditadas
    );

    const metrosPorBoca = parseFloat(formData.metros) / bocasEditadas;
    
    bocasDistribuidas.forEach((boca, index) => {
      const novaOrdem = {
        op: `${formData.op}-BOCA${boca}`,
        cliente: formData.cliente,
        referencia: formData.referencia,
        largura: parseFloat(formData.largura),
        cor: formData.cor,
        metros: index === bocasDistribuidas.length - 1 
          ? parseFloat(formData.metros) - (metrosPorBoca * (bocasDistribuidas.length - 1))
          : metrosPorBoca,
        dataEntrega: formData.dataEntrega,
        tearAtribuido: tearEditado,
        bocasUtilizadas: 1,
        tempoProducaoMinutos: calcularTempoProducao(metrosPorBoca, formData.referencia, 1),
        status: 'AGUARDANDO' as const,
        observacoes: formData.observacoes,
        sequencia: 999 + index,
        dataEntrada: formData.dataEntrada,
        dataSaida: dataSaidaCalculada,
        numeroBoca: boca,
      };
      
      adicionarOrdem(novaOrdem);
    });

    setOrdemConfirmada(true);
    toast.success(`Ordem lançada em ${bocasEditadas} boca(s) no ${tearEditado}!`);
    
    setTimeout(() => {
      setFormData({ op: '', cliente: '', referencia: '', largura: '', cor: '', metros: '', dataEntrada: '', dataEntrega: '', observacoes: '' });
      setDataSaidaCalculada('');
      setRecomendacao(null);
      setTearEditado(null);
      setBocasEditadas(null);
      setOrdemConfirmada(false);
    }, 2000);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="border-b-2 border-border pb-6">
        <h1 className="text-3xl font-mono font-bold tracking-tight">NOVA ORDEM DE PRODUÇÃO</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">
          LANÇAR NOVA ORDEM COM IA ESPECIALIZADA EM PCP TÊXTIL
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Dados da Ordem */}
          <Card className="brutalist-card">
            <CardHeader>
              <CardTitle className="font-mono">DADOS DA ORDEM</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="font-mono font-bold text-sm">OP *</Label>
                  <Input
                    placeholder="Ex: 15000"
                    value={formData.op}
                    onChange={(e) => handleInputChange('op', e.target.value)}
                    className="brutalist-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="font-mono font-bold text-sm">CLIENTE *</Label>
                  <Input
                    placeholder="Ex: USAFLEX"
                    value={formData.cliente}
                    onChange={(e) => handleInputChange('cliente', e.target.value)}
                    className="brutalist-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="font-mono font-bold text-sm">METROS *</Label>
                  <Input
                    type="number"
                    placeholder="Ex: 500"
                    value={formData.metros}
                    onChange={(e) => handleInputChange('metros', e.target.value)}
                    className="brutalist-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="font-mono font-bold text-sm">DATA ENTRADA *</Label>
                  <Input
                    type="date"
                    value={formData.dataEntrada}
                    onChange={(e) => handleInputChange('dataEntrada', e.target.value)}
                    className="brutalist-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="font-mono font-bold text-sm">DATA SAÍDA (CALCULADA)</Label>
                  <Input
                    type="text"
                    value={dataSaidaCalculada}
                    disabled
                    className="brutalist-input bg-gray-100 dark:bg-gray-900/30 cursor-not-allowed"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="font-mono font-bold text-sm">DATA ENTREGA *</Label>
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
                  value={formData.observacoes}
                  onChange={(e) => handleInputChange('observacoes', e.target.value)}
                  placeholder="Notas adicionais..."
                  className="brutalist-input min-h-20"
                />
              </div>
            </CardContent>
          </Card>

          {/* Seleção de Produto */}
          <Card className="brutalist-card">
            <CardHeader>
              <CardTitle className="font-mono">PRODUTO *</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="font-mono font-bold text-sm">REFERÊNCIA *</Label>
                <Select value={formData.referencia} onValueChange={(value) => handleInputChange('referencia', value)}>
                  <SelectTrigger className="brutalist-input">
                    <SelectValue placeholder="Selecione ou crie novo" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(produtos).map((prod) => (
                      <SelectItem key={prod.referencia} value={prod.referencia}>
                        {prod.referencia} - {prod.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {produtoSelecionado && (
                <>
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

                  <div className="flex gap-2 pt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-border flex-1"
                      onClick={() => {
                        const novaLarg = prompt('Digite a nova largura (mm):');
                        if (novaLarg) {
                          adicionarLargura(formData.referencia, parseFloat(novaLarg));
                          toast.success('Largura adicionada!');
                        }
                      }}
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      Adicionar Largura
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-border flex-1"
                      onClick={() => {
                        const novaCor = prompt('Digite a nova cor:');
                        if (novaCor) {
                          adicionarCor(formData.referencia, novaCor);
                          toast.success('Cor adicionada!');
                        }
                      }}
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      Adicionar Cor
                    </Button>
                  </div>
                </>
              )}

              {/* Criar Novo Produto */}
              <div className="border-t-2 border-border pt-4 mt-4">
                <h3 className="font-mono font-bold text-sm mb-3">CRIAR NOVO PRODUTO</h3>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <Input
                    placeholder="Referência"
                    value={novoReferencia}
                    onChange={(e) => setNovoReferencia(e.target.value)}
                    className="brutalist-input text-xs"
                  />
                  <Input
                    placeholder="Nome"
                    value={novoNome}
                    onChange={(e) => setNovoNome(e.target.value)}
                    className="brutalist-input text-xs"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <Input
                    placeholder="Produção por Hora (m/h)"
                    type="number"
                    value={novaVelocidade}
                    onChange={(e) => setNovaVelocidade(e.target.value)}
                    className="brutalist-input text-xs"
                  />
                  <Input
                    placeholder="Largura (mm)"
                    type="number"
                    value={novaLargura}
                    onChange={(e) => setNovaLargura(e.target.value)}
                    className="brutalist-input text-xs"
                  />
                  <Input
                    placeholder="Cor"
                    value={novaCor}
                    onChange={(e) => setNovaCor(e.target.value)}
                    className="brutalist-input text-xs"
                  />
                </div>
                {novoReferencia.startsWith('EL') && (
                  <div className="grid grid-cols-1 gap-2 mb-3">
                    <Input
                      placeholder="Cor da Borracha"
                      value={novaCorBorracha}
                      onChange={(e) => setNovaCorBorracha(e.target.value)}
                      className="brutalist-input text-xs border-2 border-yellow-400"
                    />
                  </div>
                )}
                <Button
                  onClick={adicionarNovoProduto}
                  className="brutalist-btn w-full"
                >
                  <Plus className="h-3 w-3 mr-2" />
                  CRIAR PRODUTO
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Botão Analisar */}
          <Button
            onClick={analisarOrdem}
            className="brutalist-btn w-full h-12 text-base"
          >
            <Zap className="h-4 w-4 mr-2" />
            ANALISAR COM IA
          </Button>
        </div>

        {/* Painel de Recomendação */}
        <div className="space-y-4">
          {erro && (
            <Card className="border-2 border-red-500 bg-red-50 dark:bg-red-950/20">
              <CardContent className="pt-6">
                <div className="flex gap-3">
                  <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <p className="font-mono text-sm text-red-700 dark:text-red-300">{erro}</p>
                </div>
              </CardContent>
            </Card>
          )}

          {recomendacao && (
            <Card className="brutalist-card border-2 border-primary">
              <CardHeader>
                <CardTitle className="font-mono flex items-center gap-2">
                  <Zap className="h-4 w-4" />
                  RECOMENDAÇÃO IA
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-primary/10 p-4 rounded border-2 border-primary">
                  <p className="font-mono font-bold text-sm mb-2">TEAR RECOMENDADO</p>
                  <p className="font-mono text-lg font-bold">{recomendacao.tear.id}</p>
                  <p className="font-mono text-xs text-muted-foreground mt-1">{recomendacao.tear.descricao}</p>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-secondary/50 p-3 rounded border border-border">
                    <p className="font-mono font-bold text-xs mb-1">BOCAS</p>
                    <p className="font-mono text-2xl font-bold">{bocasEditadas || recomendacao.bocasRecomendadas}</p>
                  </div>
                  <div className="bg-secondary/50 p-3 rounded border border-border">
                    <p className="font-mono font-bold text-xs mb-1">TEMPO TOTAL</p>
                    <p className="font-mono text-lg font-bold">
                      {bocasEditadas 
                        ? ((parseFloat(formData.metros) / bocasEditadas) / (obterProduto(formData.referencia)?.velocidadeProducao || 1)).toFixed(1)
                        : (recomendacao.tempoProducaoMinutos / 60).toFixed(1)
                      }h
                    </p>
                  </div>
                  <div className="bg-secondary/50 p-3 rounded border border-border">
                    <p className="font-mono font-bold text-xs mb-1">DATA SAÍDA</p>
                    <p className="font-mono text-sm font-bold">{dataSaidaCalculada || '-'}</p>
                  </div>
                </div>

                <div className="space-y-3 border-t-2 border-border pt-3">
                  <div>
                    <Label className="font-mono font-bold text-xs">TEAR (EDITÁVEL)</Label>
                    <Select value={tearEditado || ''} onValueChange={setTearEditado}>
                      <SelectTrigger className="brutalist-input text-sm mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {getTearesCompatíveis(
                          formData.referencia,
                          parseFloat(formData.largura),
                          formData.cor
                        ).map((tear) => (
                          <SelectItem key={tear.id} value={tear.id}>
                            {tear.id} - {tear.descricao}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label className="font-mono font-bold text-xs">BOCAS (EDITÁVEL)</Label>
                    <Input
                      type="number"
                      min="1"
                      max="10"
                      value={bocasEditadas || ''}
                      onChange={(e) => setBocasEditadas(parseInt(e.target.value) || 1)}
                      className="brutalist-input text-sm mt-1"
                    />
                  </div>

                  <div>
                    <Label className="font-mono font-bold text-xs">DATA SAÍDA CALCULADA</Label>
                    <Input
                      type="date"
                      value={dataSaidaCalculada}
                      disabled
                      className="brutalist-input text-sm mt-1 bg-muted"
                    />
                  </div>
                </div>

                <Button
                  onClick={confirmarProgramacao}
                  className="brutalist-btn w-full mt-4"
                  disabled={ordemConfirmada}
                >
                  {ordemConfirmada ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      CONFIRMADO!
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      CONFIRMAR PROGRAMAÇÃO
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
