import DashboardLayout from "@/components/DashboardLayout";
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
import { useState } from "react";
import { toast } from "sonner";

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
    dataEntrega: '',
    observacoes: '',
  });

  const [recomendacao, setRecomendacao] = useState<any>(null);
  const [erro, setErro] = useState('');
  const [ordemConfirmada, setOrdemConfirmada] = useState(false);
  
  // Estados para adicionar novos produtos
  const [novoReferencia, setNovoReferencia] = useState('');
  const [novoNome, setNovoNome] = useState('');
  const [novaVelocidade, setNovaVelocidade] = useState('');
  const [novaLargura, setNovaLargura] = useState('');
  const [novaCor, setNovaCor] = useState('');
  
  // Estados para editar recomendação
  const [tearEditado, setTearEditado] = useState<string | null>(null);
  const [bocasEditadas, setBocasEditadas] = useState<number | null>(null);

  const todasTeares = getTodosTeares();
  const produtoSelecionado = produtos[formData.referencia];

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
    };

    adicionarProduto(novoProduto);
    toast.success(`Produto ${novoReferencia} adicionado!`);
    
    setNovoReferencia('');
    setNovoNome('');
    setNovaVelocidade('');
    setNovaLargura('');
    setNovaCor('');
  };

  const analisarOrdem = () => {
    if (!formData.op || !formData.cliente || !formData.referencia || !formData.largura || !formData.cor || !formData.metros || !formData.dataEntrega) {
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

    const metrosPorBoca = parseFloat(formData.metros) / bocasEditadas;
    
    // Criar uma ordem para cada boca
    for (let i = 0; i < bocasEditadas; i++) {
      const novaOrdem = {
        op: `${formData.op}-BOCA${i + 1}`,
        cliente: formData.cliente,
        referencia: formData.referencia,
        largura: parseFloat(formData.largura),
        cor: formData.cor,
        metros: metrosPorBoca,
        dataEntrega: formData.dataEntrega,
        tearAtribuido: tearEditado,
        bocasUtilizadas: 1,
        tempoProducaoMinutos: calcularTempoProducao(metrosPorBoca, formData.referencia, 1),
        status: 'AGUARDANDO' as const,
        observacoes: formData.observacoes,
        sequencia: 999 + i,
      };
      
      adicionarOrdem(novaOrdem);
    }

    setOrdemConfirmada(true);
    toast.success(`Ordem lançada em ${bocasEditadas} boca(s) no ${tearEditado}!`);
    
    setTimeout(() => {
      setFormData({ op: '', cliente: '', referencia: '', largura: '', cor: '', metros: '', dataEntrega: '', observacoes: '' });
      setRecomendacao(null);
      setTearEditado(null);
      setBocasEditadas(null);
      setOrdemConfirmada(false);
    }, 2000);
  };

  return (
    <DashboardLayout>
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="border-b-2 border-border pb-6">
          <h1 className="text-3xl font-mono font-bold tracking-tight">NOVA ORDEM DE PRODUÇÃO</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">
            LANÇAR NOVA ORDEM COM IA ESPECIALIZADA EM PCP TÊXTIL
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Coluna Principal - Formulário */}
          <div className="lg:col-span-2 space-y-6">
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
                      value={formData.op}
                      onChange={(e) => handleInputChange('op', e.target.value)}
                      placeholder="Ex: 15000"
                      className="brutalist-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="font-mono font-bold text-sm">CLIENTE *</Label>
                    <Input
                      value={formData.cliente}
                      onChange={(e) => handleInputChange('cliente', e.target.value)}
                      placeholder="Ex: USAFLEX"
                      className="brutalist-input"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="font-mono font-bold text-sm">METROS *</Label>
                    <Input
                      type="number"
                      value={formData.metros}
                      onChange={(e) => handleInputChange('metros', e.target.value)}
                      placeholder="Ex: 500"
                      className="brutalist-input"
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
              </CardContent>
            </Card>

            {/* Novo Produto */}
            <Card className="brutalist-card border-yellow-400 bg-yellow-50/30 dark:bg-yellow-900/10">
              <CardHeader>
                <CardTitle className="font-mono text-sm">CRIAR NOVO PRODUTO</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    placeholder="Referência"
                    value={novoReferencia}
                    onChange={(e) => setNovoReferencia(e.target.value)}
                    className="brutalist-input h-8 text-xs"
                  />
                  <Input
                    placeholder="Nome"
                    value={novoNome}
                    onChange={(e) => setNovoNome(e.target.value)}
                    className="brutalist-input h-8 text-xs"
                  />
                </div>
                <div className={`grid gap-2 ${novoReferencia.toUpperCase().startsWith('EL') ? 'grid-cols-4' : 'grid-cols-3'}`}>
                  <Input
                    type="number"
                    placeholder="Produção por Hora (m/h)"
                    value={novaVelocidade}
                    onChange={(e) => setNovaVelocidade(e.target.value)}
                    className="brutalist-input h-8 text-xs"
                  />
                  <Input
                    type="number"
                    placeholder="Largura (mm)"
                    value={novaLargura}
                    onChange={(e) => setNovaLargura(e.target.value)}
                    className="brutalist-input h-8 text-xs"
                  />
                  <Input
                    placeholder="Cor"
                    value={novaCor}
                    onChange={(e) => setNovaCor(e.target.value)}
                    className="brutalist-input h-8 text-xs"
                  />
                  {novoReferencia.toUpperCase().startsWith('EL') && (
                    <Input
                      placeholder="Cor Borracha"
                      className="brutalist-input h-8 text-xs"
                    />
                  )}
                </div>
                <Button
                  size="sm"
                  onClick={adicionarNovoProduto}
                  className="brutalist-btn w-full h-8 text-xs"
                >
                  <Plus className="h-3 w-3 mr-1" />
                  Criar Produto
                </Button>
              </CardContent>
            </Card>

            {/* Botão Analisar */}
            <Button
              onClick={analisarOrdem}
              className="brutalist-btn w-full h-10"
            >
              <Zap className="mr-2 h-4 w-4" />
              ANALISAR COM IA
            </Button>
          </div>

          {/* Coluna Lateral - Recomendação */}
          <div className="space-y-6">
            {erro && (
              <Card className="brutalist-card border-red-300 bg-red-50 dark:bg-red-900/20">
                <CardContent className="pt-6">
                  <div className="flex gap-3">
                    <AlertCircle className="h-5 w-5 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" />
                    <p className="font-mono text-sm text-red-800 dark:text-red-300">{erro}</p>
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
                      <p className="font-mono font-bold text-green-800 dark:text-green-300">Ordem lançada!</p>
                      <p className="font-mono text-xs text-green-700 dark:text-green-400">Distribuída por bocas</p>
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
                    <Select value={tearEditado || ''} onValueChange={setTearEditado}>
                      <SelectTrigger className="brutalist-input">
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

                  <div className="grid grid-cols-2 gap-3">
                    <div className="border-2 border-border p-3 bg-secondary/20">
                      <div className="text-xs font-mono text-muted-foreground">BOCAS</div>
                      <Input
                        type="number"
                        value={bocasEditadas || ''}
                        onChange={(e) => setBocasEditadas(parseInt(e.target.value) || 1)}
                        className="brutalist-input h-8 text-sm font-bold mt-1"
                        min="1"
                      />
                    </div>
                    <div className="border-2 border-border p-3 bg-secondary/20">
                      <div className="text-xs font-mono text-muted-foreground">METROS/BOCA</div>
                      <div className="text-sm font-mono font-bold mt-2">
                        {bocasEditadas ? (parseFloat(formData.metros) / bocasEditadas).toFixed(1) : '0'}
                      </div>
                    </div>
                  </div>

                  <div className="bg-blue-50 dark:bg-blue-900/20 p-3 border-l-4 border-blue-500">
                    <div className="text-xs font-mono font-bold text-blue-800 dark:text-blue-300 mb-1">
                      TEMPO TOTAL
                    </div>
                    <div className="text-sm font-mono text-blue-700 dark:text-blue-400 flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      {recomendacao.tempoHoras}h
                    </div>
                  </div>

                  <Button
                    className="brutalist-btn w-full h-10 text-sm"
                    onClick={confirmarProgramacao}
                  >
                    <Zap className="mr-2 h-4 w-4" />
                    CONFIRMAR PROGRAMAÇÃO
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
