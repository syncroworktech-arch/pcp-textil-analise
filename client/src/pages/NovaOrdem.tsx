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
    // Quando seleciona um produto, preencher automaticamente largura, cor e corBorracha
    if (field === 'referencia') {
      const produto = obterProduto(value);
      if (produto) {
        setFormData(prev => ({
          ...prev,
          referencia: value,
          largura: produto.largura || '',
          cor: produto.cor || '',
        }));
        // Preencher cor da borracha se for produto EL
        if (value.startsWith('EL') && produto.corBorracha) {
          setCorBorrachaFormData(produto.corBorracha);
        } else {
          setCorBorrachaFormData('');
        }
      }
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }
    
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
                  <Label className="font-mono font-bold text-xs">QUANTIDADE (METROS)*</Label>
                  <Input
                    type="number"
                    placeholder="Metros"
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
                    onChange={(e) => handleFormChange('observacoes', e.target.value)}
                    className="brutalist-input text-sm mt-1 min-h-20"
                  />
                </div>

                {erro && (
                  <div className="flex gap-2 p-3 bg-red-50 border border-red-300 rounded">
                    <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <span className="text-sm text-red-700">{erro}</span>
                  </div>
                )}

                <button
                  onClick={analisarOrdem}
                  className="w-full px-4 py-2 bg-yellow-400 text-black font-mono font-bold text-sm border-2 border-black hover:bg-yellow-300 transition"
                >
                  <Zap className="inline h-4 w-4 mr-2" />
                  ANALISAR ORDEM
                </button>
              </CardContent>
            </Card>
          </div>

          {/* Recomendação e Análise */}
          {recomendacao && (
            <div className="space-y-4">
              <Card className="border-2 border-green-500 bg-green-50">
                <CardHeader className="bg-green-100 border-b-2 border-green-500">
                  <CardTitle className="font-mono text-base flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                    TEAR RECOMENDADO
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6 space-y-4">
                  <div>
                    <p className="font-mono font-bold text-sm">TEAR: {recomendacao.tear.nome}</p>
                    <p className="text-sm text-muted-foreground">ID: {recomendacao.tear.id}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="font-mono font-bold text-xs">BOCAS DISPONÍVEIS</Label>
                      <p className="font-mono text-lg">{recomendacao.tear.bocas}</p>
                    </div>
                    <div>
                      <Label className="font-mono font-bold text-xs">BOCAS A USAR</Label>
                      <Input
                        type="number"
                        min="1"
                        max={recomendacao.tear.bocas}
                        value={bocasEditadas || ''}
                        onChange={(e) => setBocasEditadas(parseInt(e.target.value) || 1)}
                        className="brutalist-input text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <Label className="font-mono font-bold text-xs">DATA SAÍDA ESTIMADA</Label>
                    <p className="font-mono text-sm bg-yellow-100 p-2 border border-yellow-400">
                      {dataSaidaCalculada || 'Calculando...'}
                    </p>
                  </div>

                  <button
                    onClick={confirmarProgramacao}
                    disabled={ordemConfirmada}
                    className="w-full px-4 py-2 bg-green-500 text-white font-mono font-bold text-sm border-2 border-green-700 hover:bg-green-600 transition disabled:opacity-50"
                  >
                    {ordemConfirmada ? '✓ CONFIRMADA' : 'CONFIRMAR PROGRAMAÇÃO'}
                  </button>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
