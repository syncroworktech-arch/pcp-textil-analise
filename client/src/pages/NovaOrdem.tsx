import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useOrdens } from "@/contexts/OrdensContext";
import { useProdutos } from "@/contexts/ProdutosContext";
import { getTodosTeares, calcularTempoProducao } from "@/data/teares";
import { AlertCircle, CheckCircle2, Plus, Zap } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { calcularDistribuicaoBocas } from "@/lib/bocasDistribution";
import { recomendarTearInteligente } from "@/lib/recomendadorInteligente";
import DashboardLayout from "@/components/DashboardLayout";

export default function NovaOrdem() {
  const { adicionarOrdem, ordens } = useOrdens();
  const { produtos, obterProduto, adicionarProduto } = useProdutos();
  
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
  const [corBorrachaFormData, setCorBorrachaFormData] = useState('');
  
  // Estados para editar recomendação
  const [tearEditado, setTearEditado] = useState<string | null>(null);
  const [bocasEditadas, setBocasEditadas] = useState<number | null>(null);

  const todasTeares = getTodosTeares();
  const produtoSelecionado = produtos[formData.referencia];

  const handleFormChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    if (field === 'metros' || field === 'dataEntrada') {
      calcularDataSaida();
    }
  };

  const calcularDataSaida = () => {
    if (!formData.dataEntrada || !formData.metros || !formData.referencia) return;
    
    const produto = obterProduto(formData.referencia);
    if (!produto || !produto.velocidadeProducao) return;

    const dataEntrada = new Date(formData.dataEntrada);
    const bocas = bocasEditadas || 1;
    const horasNecessarias = parseFloat(formData.metros) / (produto.velocidadeProducao * bocas);
    const horasPorDia = 12;
    const diasNecessarios = Math.ceil(horasNecessarias / horasPorDia);
    
    const dataSaida = new Date(dataEntrada);
    dataSaida.setDate(dataSaida.getDate() + diasNecessarios);
    
    setDataSaidaCalculada(dataSaida.toISOString().split('T')[0]);
  };

  const adicionarNovoProduto = () => {
    if (!novoReferencia || !novoNome || !novaVelocidade) {
      toast.error('Preencha referência, nome e produção por hora');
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

    // Usar recomendador inteligente
    const recomendacaoIA = recomendarTearInteligente(
      formData.referencia,
      parseFloat(formData.largura),
      formData.cor,
      corBorrachaFormData,
      parseFloat(formData.metros),
      formData.cliente,
      ordens
    );

    if (!recomendacaoIA) {
      setErro('Nenhum tear compatível encontrado para este produto');
      return;
    }

    setRecomendacao(recomendacaoIA);
    setTearEditado(recomendacaoIA.tear.id);
    setBocasEditadas(recomendacaoIA.bocas);
    setErro('');
    calcularDataSaida();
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
        corBorracha: corBorrachaFormData,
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
        metrosPorHora: 16,
      };
      
      adicionarOrdem(novaOrdem);
    });

    setOrdemConfirmada(true);
    toast.success(`Ordem lançada em ${bocasEditadas} boca(s) no ${tearEditado}!`);
    
    setTimeout(() => {
      setFormData({ op: '', cliente: '', referencia: '', largura: '', cor: '', metros: '', dataEntrada: '', dataEntrega: '', observacoes: '' });
      setDataSaidaCalculada('');
      setCorBorrachaFormData('');
      setRecomendacao(null);
      setTearEditado(null);
      setBocasEditadas(null);
      setOrdemConfirmada(false);
    }, 2000);
  };

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Formulário */}
          <div className="space-y-4">
            <Card className="border-2 border-border">
              <CardHeader className="bg-secondary/50 border-b-2 border-border">
                <CardTitle className="font-mono text-base">NOVA ORDEM DE PRODUÇÃO</CardTitle>
              </CardHeader>
              <CardContent className="pt-6 space-y-3">
                {/* OP e Cliente */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="font-mono font-bold text-xs">OP*</Label>
                    <Input
                      placeholder="Número OP"
                      value={formData.op}
                      onChange={(e) => handleFormChange('op', e.target.value)}
                      className="brutalist-input text-sm mt-1"
                    />
                  </div>
                  <div>
                    <Label className="font-mono font-bold text-xs">CLIENTE*</Label>
                    <Input
                      placeholder="Nome do cliente"
                      value={formData.cliente}
                      onChange={(e) => handleFormChange('cliente', e.target.value)}
                      className="brutalist-input text-sm mt-1"
                    />
                  </div>
                </div>

                {/* Produto */}
                <div>
                  <Label className="font-mono font-bold text-xs">REFERÊNCIA*</Label>
                  <Select value={formData.referencia} onValueChange={(value) => handleFormChange('referencia', value)}>
                    <SelectTrigger className="brutalist-input text-sm mt-1">
                      <SelectValue placeholder="Selecione um produto" />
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

                {/* Largura e Cor */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="font-mono font-bold text-xs">LARGURA (MM)*</Label>
                    <Input
                      type="number"
                      placeholder="Largura"
                      value={formData.largura}
                      onChange={(e) => handleFormChange('largura', e.target.value)}
                      className="brutalist-input text-sm mt-1"
                    />
                  </div>
                  <div>
                    <Label className="font-mono font-bold text-xs">COR*</Label>
                    <Input
                      placeholder="Cor"
                      value={formData.cor}
                      onChange={(e) => handleFormChange('cor', e.target.value)}
                      className="brutalist-input text-sm mt-1"
                    />
                  </div>
                </div>

                {/* Cor Borracha para EL */}
                {formData.referencia.startsWith('EL') && (
                  <div>
                    <Label className="font-mono font-bold text-xs">COR BORRACHA*</Label>
                    <Input
                      placeholder="Cor da borracha"
                      value={corBorrachaFormData}
                      onChange={(e) => setCorBorrachaFormData(e.target.value)}
                      className="brutalist-input text-sm mt-1 border-2 border-yellow-400"
                    />
                  </div>
                )}

                {/* Metros */}
                <div>
                  <Label className="font-mono font-bold text-xs">METROS*</Label>
                  <Input
                    type="number"
                    placeholder="Quantidade de metros"
                    value={formData.metros}
                    onChange={(e) => handleFormChange('metros', e.target.value)}
                    className="brutalist-input text-sm mt-1"
                  />
                </div>

                {/* Datas */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label className="font-mono font-bold text-xs">DATA ENTRADA*</Label>
                    <Input
                      type="date"
                      value={formData.dataEntrada}
                      onChange={(e) => handleFormChange('dataEntrada', e.target.value)}
                      className="brutalist-input text-sm mt-1"
                    />
                  </div>
                  <div>
                    <Label className="font-mono font-bold text-xs">DATA ENTREGA*</Label>
                    <Input
                      type="date"
                      value={formData.dataEntrega}
                      onChange={(e) => handleFormChange('dataEntrega', e.target.value)}
                      className="brutalist-input text-sm mt-1"
                    />
                  </div>
                </div>

                {/* Observações */}
                <div>
                  <Label className="font-mono font-bold text-xs">OBSERVAÇÕES</Label>
                  <Textarea
                    placeholder="Observações adicionais"
                    value={formData.observacoes}
                    onChange={(e) => setFormData(prev => ({ ...prev, observacoes: e.target.value }))}
                    className="brutalist-input text-sm mt-1"
                    rows={2}
                  />
                </div>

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
                  <div className="flex gap-2">
                    <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <p className="font-mono text-sm text-red-600">{erro}</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {recomendacao && (
              <Card className="border-2 border-border bg-secondary/30">
                <CardHeader className="bg-secondary/50 border-b-2 border-border">
                  <CardTitle className="font-mono text-base">✓ RECOMENDAÇÃO IA</CardTitle>
                  <p className="font-mono text-xs text-muted-foreground mt-1">{recomendacao.motivo}</p>
                </CardHeader>
                <CardContent className="pt-6 space-y-4">
                  <div className="bg-secondary/50 p-3 rounded border border-border">
                    <p className="font-mono text-lg font-bold">{recomendacao.tear.id}</p>
                    <p className="font-mono text-xs text-muted-foreground mt-1">{recomendacao.tear.descricao}</p>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-secondary/50 p-3 rounded border border-border">
                      <p className="font-mono font-bold text-xs mb-1">BOCAS</p>
                      <p className="font-mono text-2xl font-bold">{bocasEditadas || recomendacao.bocas}</p>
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
                      <Select value={tearEditado || ''} onValueChange={(value) => {
                        setTearEditado(value);
                        calcularDataSaida();
                      }}>
                        <SelectTrigger className="brutalist-input text-sm mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {todasTeares.map((tear) => (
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
                        onChange={(e) => {
                          setBocasEditadas(parseInt(e.target.value) || 1);
                          calcularDataSaida();
                        }}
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
    </DashboardLayout>
  );
}
