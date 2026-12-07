import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Save, X, Factory, Settings2 } from "lucide-react";

interface MaquinaForm {
  nome: string;
  tipo: string;
  bocas: number;
  larguraMaxima: number;
  alimentador: string;
  velocidadeMedia: number;
  produtosCompativeis: string;
  descricao: string;
}

const formVazio: MaquinaForm = {
  nome: "",
  tipo: "Tear chinesa",
  bocas: 8,
  larguraMaxima: 55,
  alimentador: "COM",
  velocidadeMedia: 25,
  produtosCompativeis: "",
  descricao: "",
};

export default function GestaoMaquinas() {
  const { data: maquinas, isLoading, refetch } = trpc.maquinas.listar.useQuery();
  const criarMaquina = trpc.maquinas.criar.useMutation({
    onSuccess: () => {
      toast.success("Máquina adicionada com sucesso!");
      refetch();
      setModoAdicionar(false);
      setForm({ ...formVazio });
    },
    onError: (err) => toast.error("Erro ao adicionar: " + err.message),
  });
  const atualizarMaquina = trpc.maquinas.atualizar.useMutation({
    onSuccess: () => {
      toast.success("Máquina atualizada com sucesso!");
      refetch();
      setEditandoId(null);
    },
    onError: (err) => toast.error("Erro ao atualizar: " + err.message),
  });
  const removerMaquina = trpc.maquinas.remover.useMutation({
    onSuccess: () => {
      toast.success("Máquina removida com sucesso!");
      refetch();
    },
    onError: (err) => toast.error("Erro ao remover: " + err.message),
  });

  const [modoAdicionar, setModoAdicionar] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [form, setForm] = useState<MaquinaForm>({ ...formVazio });
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const handleSalvarNova = () => {
    if (!form.nome.trim()) {
      toast.error("Nome da máquina é obrigatório");
      return;
    }
    criarMaquina.mutate({
      nome: form.nome,
      tipo: form.tipo,
      bocas: form.bocas,
      larguraMaxima: form.larguraMaxima,
      alimentador: form.alimentador,
      velocidadeMedia: form.velocidadeMedia,
      produtosCompativeis: form.produtosCompativeis,
      descricao: form.descricao,
    });
  };

  const handleEditar = (maq: any) => {
    setEditandoId(maq.id);
    setForm({
      nome: maq.nome || "",
      tipo: maq.tipo || "Tear chinesa",
      bocas: maq.bocas || 8,
      larguraMaxima: maq.larguraMaxima || 55,
      alimentador: maq.alimentador || "COM",
      velocidadeMedia: maq.velocidadeMedia || 25,
      produtosCompativeis: maq.produtosCompativeis || "",
      descricao: maq.descricao || "",
    });
  };

  const handleSalvarEdicao = () => {
    if (!editandoId) return;
    atualizarMaquina.mutate({
      id: editandoId,
      nome: form.nome,
      tipo: form.tipo,
      bocas: form.bocas,
      larguraMaxima: form.larguraMaxima,
      alimentador: form.alimentador,
      velocidadeMedia: form.velocidadeMedia,
      produtosCompativeis: form.produtosCompativeis,
      descricao: form.descricao,
    });
  };

  const handleRemover = (id: number) => {
    removerMaquina.mutate({ id });
    setConfirmDelete(null);
  };

  const renderFormulario = (onSalvar: () => void, onCancelar: () => void) => (
    <Card className="brutalist-card border-primary/15 bg-primary/5">
      <CardContent className="pt-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {/* Nome */}
          <div>
            <label className="text-xs font-mono font-bold text-muted-foreground block mb-1">NOME *</label>
            <Input
              value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })}
              placeholder="Ex: TEAR-17"
              className="font-mono border-2 border-border"
            />
          </div>

          {/* Tipo */}
          <div>
            <label className="text-xs font-mono font-bold text-muted-foreground block mb-1">TIPO DE MÁQUINA</label>
            <select
              value={form.tipo}
              onChange={(e) => setForm({ ...form, tipo: e.target.value })}
              className="w-full h-9 px-3 font-mono border-2 border-border rounded-md bg-background text-sm"
            >
              <option value="Tear chinesa">Tear chinesa</option>
              <option value="Tear Ivasa">Tear Ivasa</option>
              <option value="Jacquard">Jacquard</option>
              <option value="RAMA">RAMA</option>
              <option value="URDIDEIRA">URDIDEIRA</option>
              <option value="REVISADEIRA">REVISADEIRA</option>
              <option value="CIRCULAR">CIRCULAR</option>
              <option value="TRANÇADEIRA">TRANÇADEIRA</option>
              <option value="OUTROS">OUTROS</option>
            </select>
          </div>

          {/* Bocas */}
          <div>
            <label className="text-xs font-mono font-bold text-muted-foreground block mb-1">BOCAS</label>
            <select
              value={form.bocas}
              onChange={(e) => setForm({ ...form, bocas: Number(e.target.value) })}
              className="w-full h-9 px-3 font-mono border-2 border-border rounded-md bg-background text-sm"
            >
              <option value={2}>2 bocas</option>
              <option value={4}>4 bocas</option>
              <option value={6}>6 bocas</option>
              <option value={8}>8 bocas</option>
              <option value={10}>10 bocas</option>
              <option value={12}>12 bocas</option>
            </select>
          </div>

          {/* Largura Máxima */}
          <div>
            <label className="text-xs font-mono font-bold text-muted-foreground block mb-1">LARGURA MÁX. (mm)</label>
            <Input
              type="number"
              value={form.larguraMaxima}
              onChange={(e) => setForm({ ...form, larguraMaxima: Number(e.target.value) })}
              className="font-mono border-2 border-border"
            />
          </div>

          {/* Alimentador */}
          <div>
            <label className="text-xs font-mono font-bold text-muted-foreground block mb-1">ALIMENTADOR BORRACHA</label>
            <select
              value={form.alimentador}
              onChange={(e) => setForm({ ...form, alimentador: e.target.value })}
              className="w-full h-9 px-3 font-mono border-2 border-border rounded-md bg-background text-sm"
            >
              <option value="COM">COM</option>
              <option value="SEM">SEM</option>
            </select>
          </div>


        </div>

        {/* Produtos Compatíveis */}
        <div>
          <label className="text-xs font-mono font-bold text-muted-foreground block mb-1">
            PRODUTOS COMPATÍVEIS (separados por vírgula)
          </label>
          <Input
            value={form.produtosCompativeis}
            onChange={(e) => setForm({ ...form, produtosCompativeis: e.target.value })}
            placeholder="Ex: EL389, EL016, EL017"
            className="font-mono border-2 border-border"
          />
        </div>

        {/* Descrição */}
        <div>
          <label className="text-xs font-mono font-bold text-muted-foreground block mb-1">DESCRIÇÃO</label>
          <Input
            value={form.descricao}
            onChange={(e) => setForm({ ...form, descricao: e.target.value })}
            placeholder="Ex: Chinesa 8 bocas até 45mm com alimentador de borracha"
            className="font-mono border-2 border-border"
          />
        </div>

        {/* Botões */}
        <div className="flex gap-3 pt-2">
          <Button onClick={onSalvar} className="brutalist-btn">
            <Save className="mr-2 h-4 w-4" />
            Salvar
          </Button>
          <Button onClick={onCancelar} variant="outline" className="border-2 border-border font-mono font-bold">
            <X className="mr-2 h-4 w-4" />
            Cancelar
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="brutalist-card">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Factory className="w-5 h-5" />
                Gestão de Máquinas
              </CardTitle>
              <CardDescription>
                Adicione, edite ou remova máquinas/teares do sistema. Atualmente {maquinas?.length || 0} máquina(s) cadastrada(s).
              </CardDescription>
            </div>
            {!modoAdicionar && (
              <Button
                onClick={() => {
                  setModoAdicionar(true);
                  setForm({ ...formVazio });
                  setEditandoId(null);
                }}
                className="brutalist-btn"
              >
                <Plus className="mr-2 h-4 w-4" />
                Nova Máquina
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Formulário de Nova Máquina */}
          {modoAdicionar && renderFormulario(handleSalvarNova, () => setModoAdicionar(false))}

          {/* Lista de Máquinas */}
          {(!maquinas || maquinas.length === 0) && !modoAdicionar ? (
            <div className="text-center py-12 text-muted-foreground">
              <Factory className="w-12 h-12 mx-auto mb-4 opacity-30" />
              <p className="font-mono font-bold">Nenhuma máquina cadastrada</p>
              <p className="text-sm mt-2">Clique em "Nova Máquina" para adicionar seu primeiro tear.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {maquinas?.map((maq) => (
                <div key={maq.id}>
                  {editandoId === maq.id ? (
                    renderFormulario(handleSalvarEdicao, () => setEditandoId(null))
                  ) : (
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-3 sm:p-4 border-2 border-border rounded-sm hover:bg-secondary/15 transition-colors gap-3">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="w-12 h-12 border-2 border-border bg-primary/10 flex items-center justify-center rounded-sm">
                          <span className="font-mono font-bold text-primary text-sm">
                            {maq.bocas || "?"}B
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-mono font-bold text-base sm:text-lg mb-2">{maq.nome}</h4>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 bg-secondary text-xs font-mono font-bold rounded">
                              {maq.tipo || "—"}
                            </span>
                            <span className="px-2 py-0.5 bg-primary/10 text-blue-800 text-xs font-mono font-bold rounded">
                              {maq.bocas || "?"} BOCAS
                            </span>
                            <span className="px-2 py-0.5 bg-green-100 text-green-800 text-xs font-mono font-bold rounded">
                              {maq.larguraMaxima || "?"}mm
                            </span>
                            <span className={`px-2 py-0.5 text-xs font-mono font-bold rounded ${
                              maq.alimentador === "COM" 
                                ? "bg-amber-100 text-amber-800" 
                                : "bg-[#192E40]/50 text-muted-foreground"
                            }`}>
                              {maq.alimentador === "COM" ? "C/ ALIM." : "S/ ALIM."}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            {maq.descricao || "Sem descrição"} 
                            {maq.velocidadeMedia ? ` • ${maq.velocidadeMedia} m/h` : ""}
                            {maq.produtosCompativeis ? ` • Produtos: ${maq.produtosCompativeis}` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditar(maq)}
                          className="border-2 border-border font-mono"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {confirmDelete === maq.id ? (
                          <div className="flex items-center gap-1">
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleRemover(maq.id)}
                              className="font-mono text-xs"
                            >
                              Confirmar
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setConfirmDelete(null)}
                              className="border-2 border-border font-mono text-xs"
                            >
                              Não
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setConfirmDelete(maq.id)}
                            className="border-2 border-red-200 text-red-600 hover:bg-destructive/10 font-mono"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
