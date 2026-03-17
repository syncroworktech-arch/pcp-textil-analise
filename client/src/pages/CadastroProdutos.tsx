import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Trash2, Plus, Pencil, X } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function CadastroProdutos() {
  const [novoReferencia, setNovoReferencia] = useState("");
  const [novoNome, setNovoNome] = useState("");
  const [novoMetros, setNovoMetros] = useState("");
  const [novoLargura, setNovoLargura] = useState("");
  const [novoCor, setNovoCor] = useState("");
  const [novoCorBorracha, setNovoCorBorracha] = useState("");
  const [novoDescricao, setNovoDescricao] = useState("");
  const [produtoEditandoId, setProdutoEditandoId] = useState<number | null>(null);

  const { data: produtos, isLoading, refetch } = trpc.produtos.listar.useQuery();
  const criarMutation = trpc.produtos.criar.useMutation();
  const atualizarMutation = trpc.produtos.atualizar.useMutation();
  const removerMutation = trpc.produtos.remover.useMutation();

  // Verificar se a referência começa com "EL" para exibir campo de Cor da Borracha
  const mostrarCorBorracha = novoReferencia.toUpperCase().startsWith("EL");

  const handleCancelarEdicao = () => {
    setProdutoEditandoId(null);
    setNovoReferencia("");
    setNovoNome("");
    setNovoMetros("");
    setNovoLargura("");
    setNovoCor("");
    setNovoCorBorracha("");
    setNovoDescricao("");
  };

  const handleEditarProduto = (produto: any) => {
    setProdutoEditandoId(produto.id);
    setNovoReferencia(produto.referencia || "");
    setNovoNome(produto.nome || "");
    setNovoMetros(produto.metrosPorHora?.toString() || "");
    setNovoLargura(produto.largura || "");
    setNovoCor(produto.cor || "");
    setNovoCorBorracha(produto.corBorracha || "");
    setNovoDescricao(produto.descricao || "");

    // Scroll to top to see the form
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSalvarProduto = async () => {
    if (!novoReferencia.trim() || !novoNome.trim() || !novoMetros.trim()) {
      toast.error("Preencha os campos obrigatórios: Referência, Nome e Metros/Hora");
      return;
    }

    try {
      if (produtoEditandoId) {
        await atualizarMutation.mutateAsync({
          id: produtoEditandoId,
          referencia: novoReferencia,
          nome: novoNome,
          metrosPorHora: novoMetros, // string
          largura: novoLargura || undefined,
          cor: novoCor || undefined,
          corBorracha: mostrarCorBorracha ? (novoCorBorracha || undefined) : undefined,
          descricao: novoDescricao || undefined,
        });
        toast.success("Produto atualizado com sucesso!");
      } else {
        await criarMutation.mutateAsync({
          referencia: novoReferencia,
          nome: novoNome,
          metrosPorHora: parseFloat(novoMetros), // number
          largura: novoLargura || undefined,
          cor: novoCor || undefined,
          corBorracha: mostrarCorBorracha ? (novoCorBorracha || undefined) : undefined,
          descricao: novoDescricao || undefined,
        });
        toast.success("Produto criado com sucesso!");
      }

      handleCancelarEdicao();
      refetch();
    } catch (error) {
      toast.error(produtoEditandoId ? "Erro ao atualizar produto" : "Erro ao criar produto");
      console.error(error);
    }
  };

  const handleRemoverProduto = async (id: number) => {
    if (!confirm("Tem certeza que deseja remover este produto?")) return;

    try {
      await removerMutation.mutateAsync({ id });
      toast.success("Produto removido com sucesso!");
      refetch();
    } catch (error) {
      toast.error("Erro ao remover produto");
      console.error(error);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Cadastro de Produtos</h2>
        <p className="text-muted-foreground">Gerencie os produtos disponíveis para suas ordens de produção</p>
      </div>

      {/* Formulário de Novo Produto */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              {produtoEditandoId ? <Pencil className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
              {produtoEditandoId ? "Editar Produto" : "Novo Produto"}
            </CardTitle>
            <CardDescription className="pt-1.5">
              {produtoEditandoId ? "Atualize as informações do produto" : "Adicione um novo produto ao seu catálogo"}
            </CardDescription>
          </div>
          {produtoEditandoId && (
            <Button variant="outline" size="sm" onClick={handleCancelarEdicao} className="mt-0!">
              <X className="h-4 w-4 mr-1" />
              Cancelar
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Referência *</label>
              <Input
                placeholder="Ex: EL389"
                value={novoReferencia}
                onChange={(e) => setNovoReferencia(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Descrição *</label>
              <Input
                placeholder="Ex: Elástico Revestido 30mm"
                value={novoNome}
                onChange={(e) => setNovoNome(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Metros/Hora *</label>
              <Input
                type="number"
                placeholder="Ex: 16"
                value={novoMetros}
                onChange={(e) => setNovoMetros(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Largura (mm)</label>
              <Input
                placeholder="Ex: 30"
                value={novoLargura}
                onChange={(e) => setNovoLargura(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Cor Padrão</label>
              <Input
                placeholder="Ex: Preto"
                value={novoCor}
                onChange={(e) => setNovoCor(e.target.value)}
              />
            </div>
            {/* Campo de Cor da Borracha - aparece apenas para produtos EL */}
            {mostrarCorBorracha && (
              <div className="animate-in fade-in duration-300">
                <label className="text-sm font-medium">Cor da Borracha</label>
                <Input
                  placeholder="Ex: Preto, Branco, etc"
                  value={novoCorBorracha}
                  onChange={(e) => setNovoCorBorracha(e.target.value)}
                  className="border-primary/50 bg-[#0D0D0D]/50/50"
                />
              </div>
            )}

          </div>
          <Button onClick={handleSalvarProduto} disabled={criarMutation.isPending || atualizarMutation.isPending} className="w-full brutalist-btn px-6 py-6 font-semibold">
            {criarMutation.isPending || atualizarMutation.isPending ? "Salvando..." : (produtoEditandoId ? "Atualizar Produto" : "Criar Produto")}
          </Button>
        </CardContent>
      </Card>

      {/* Lista de Produtos */}
      <Card>
        <CardHeader>
          <CardTitle>Produtos Cadastrados</CardTitle>
          <CardDescription>
            {isLoading ? "Carregando..." : `${produtos?.length || 0} produto(s) cadastrado(s)`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-muted-foreground">Carregando produtos...</p>
          ) : produtos && produtos.length > 0 ? (
            <div className="space-y-2">
              {produtos.map((produto: any) => (
                <div key={produto.id} className="flex items-center justify-between p-3 border rounded-sm hover:bg-accent">
                  <div className="flex-1">
                    <p className="font-medium">{produto.nome}</p>
                    <p className="text-sm text-muted-foreground">
                      Ref: {produto.referencia} • {produto.metrosPorHora}m/h
                      {produto.largura && ` • Largura: ${produto.largura}mm`}
                      {produto.cor && ` • Cor: ${produto.cor}`}
                      {produto.corBorracha && ` • Borracha: ${produto.corBorracha}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-sky-500 hover:bg-sky-500/10"
                      onClick={() => handleEditarProduto(produto)}
                      disabled={removerMutation.isPending || atualizarMutation.isPending}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleRemoverProduto(produto.id)}
                      disabled={removerMutation.isPending || atualizarMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground text-center py-8">Nenhum produto cadastrado. Crie um novo produto acima.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
