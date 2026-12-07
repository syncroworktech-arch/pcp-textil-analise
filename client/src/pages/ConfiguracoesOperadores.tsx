import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Users, Edit2, Check, X, Trash2 } from "lucide-react";

export default function ConfiguracoesOperadores() {
  const { data: operadores = [], refetch: refetchOperadores } = trpc.montagemOperadores.listarOperadores.useQuery();
  const criarOperador = trpc.montagemOperadores.criarOperador.useMutation({
    onSuccess: () => {
      toast.success("Operador registrado com sucesso!");
      refetchOperadores();
      setNovoOperador("");
    },
    onError: (err) => {
      toast.error(err.message || "Erro ao registrar operador");
    }
  });
  const [novoOperador, setNovoOperador] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");

  const atualizarOperador = trpc.montagemOperadores.atualizarOperador.useMutation({
    onSuccess: () => {
      toast.success("Operador atualizado!");
      setEditingId(null);
      refetchOperadores();
    },
    onError: (err) => toast.error(err.message || "Erro ao atualizar")
  });

  const excluirOperador = trpc.montagemOperadores.excluirOperador.useMutation({
    onSuccess: () => {
      toast.success("Operador excluído!");
      refetchOperadores();
    },
    onError: (err) => toast.error(err.message || "Erro ao excluir")
  });

  const handleEdit = (op: any) => {
    setEditingId(op.id);
    setEditName(op.nome);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditName("");
  };

  const saveEdit = (id: number) => {
    if (!editName.trim()) return;
    atualizarOperador.mutate({ id, nome: editName.trim() });
  };

  return (
    <Card className="brutalist-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="w-5 h-5 text-[#05F2DB]" />
          Operadores (Montagem)
        </CardTitle>
        <CardDescription>Gerencie a equipe que realizará as montagens das OPs.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        
        <div className="space-y-3 p-4 bg-[#0D0D0D]/50 border-2 border-border/50 rounded-sm">
          <h3 className="text-sm font-bold text-zinc-200">Registrar Novo Operador</h3>
          <div className="flex flex-col sm:flex-row gap-2">
            <Input 
              placeholder="Nome do operador..." 
              className="bg-zinc-950/50 border-zinc-700/50 text-base sm:text-sm h-11 sm:h-9 sm:max-w-sm" 
              value={novoOperador} 
              onChange={e => setNovoOperador(e.target.value)} 
            />
            <Button 
              className="bg-[#11AEBF] hover:bg-[#11AEBF]/80 text-[#0D0D0D] font-bold px-6 shrink-0 h-11 sm:h-9" 
              onClick={() => novoOperador.trim() && criarOperador.mutate({ nome: novoOperador.trim() })}
              disabled={criarOperador.isPending || !novoOperador.trim()}
            >
              Salvar Operador
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-widest px-1">Equipe de Montagem Registrada</h3>
          {operadores.length === 0 ? (
            <div className="text-center text-zinc-500 py-6 italic text-sm border-2 border-dashed border-zinc-800 rounded-sm">
              Nenhum operador registrado no momento.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {operadores.map(op => (
                <div key={op.id} className="bg-[#192E40]/10 border border-[#11AEBF]/15 p-3.5 rounded-sm flex items-center justify-between shadow-sm group">
                  {editingId === op.id ? (
                    <div className="flex items-center gap-2 w-full">
                      <Input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="h-8 text-sm bg-zinc-950/50 border-zinc-700/50"
                        autoFocus
                      />
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10" onClick={() => saveEdit(op.id)} disabled={atualizarOperador.isPending}>
                        <Check className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-zinc-400 hover:text-zinc-300 hover:bg-zinc-800" onClick={cancelEdit}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 min-w-0 flex-wrap">
                        <span className="font-bold text-zinc-200 ml-1 break-words">{op.nome}</span>
                        <span className="text-[10px] uppercase font-bold tracking-widest text-[#05F2DB] bg-[#05F2DB]/10 px-2 py-1 rounded">Ativo</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10" onClick={() => handleEdit(op)}>
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10" onClick={() => confirm('Tem certeza que deseja excluir o operador ' + op.nome + '?') && excluirOperador.mutate({ id: op.id })} disabled={excluirOperador.isPending}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        
      </CardContent>
    </Card>
  );
}
