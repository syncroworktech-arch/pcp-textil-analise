import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/_core/hooks/useAuth";
import { LogOut, User, Lock, Bell, Package, FileText, Factory, Building2, Users, Settings, Database } from "lucide-react";
import CadastroProdutos from "./CadastroProdutos";
import GestaoMaquinas from "./GestaoMaquinas";
import ConfiguracoesPerfil from "./ConfiguracoesPerfil";
import ConfiguracoesSeguranca from "./ConfiguracoesSeguranca";
import PerfilEmpresa from "./PerfilEmpresa";
import ConfiguracoesOperadores from "./ConfiguracoesOperadores";

export default function Configuracoes() {
  const { user, logout } = useAuth();
  const [abaAtiva, setAbaAtiva] = useState<'perfil' | 'empresa' | 'seguranca' | 'notificacoes' | 'dados' | 'produtos' | 'maquinas' | 'operadores' | 'sair'>(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.replace('#', '');
      if (['perfil', 'empresa', 'seguranca', 'notificacoes', 'dados', 'produtos', 'maquinas', 'operadores', 'sair'].includes(hash)) {
        return hash as any;
      }
    }
    return 'empresa';
  });

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (['perfil', 'empresa', 'seguranca', 'notificacoes', 'dados', 'produtos', 'maquinas', 'operadores', 'sair'].includes(hash)) {
        setAbaAtiva(hash as any);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleTabChange = (abaId: any) => {
    setAbaAtiva(abaId);
    window.location.hash = abaId;
  };

  const handleLogout = async () => {
    await logout();
    window.location.href = "/login";
  };

  const abas = [
    { id: 'perfil' as const, label: 'Perfil', icon: User },
    { id: 'empresa' as const, label: 'Empresa', icon: Building2 },
    { id: 'maquinas' as const, label: 'Máquinas', icon: Factory },
    { id: 'produtos' as const, label: 'Produtos', icon: Package },
    { id: 'operadores' as const, label: 'Operadores', icon: Users },
    { id: 'seguranca' as const, label: 'Segurança', icon: Lock },
    { id: 'notificacoes' as const, label: 'Notificações', icon: Bell },
    { id: 'dados' as const, label: 'Dados', icon: Database },
    { id: 'sair' as const, label: 'Sair da Conta', icon: LogOut, destructive: true },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6 sm:space-y-8 p-4 sm:p-6 md:p-8 max-w-7xl mx-auto animate-in fade-in duration-500">
        
        {/* Header Premium */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-zinc-900/40 p-4 sm:p-5 rounded-sm border border-zinc-800/60 shadow-sm backdrop-blur-sm relative overflow-hidden">
          <div className="absolute -right-20 -top-20 w-60 h-60 bg-indigo-500 opacity-5 rounded-full blur-3xl"></div>
          <div className="flex items-center gap-4 relative z-10">
            <div className="bg-zinc-800/50 p-3 sm:p-4 rounded-sm border border-zinc-700/50 shadow-inner shrink-0">
              <Settings className="w-6 h-6 sm:w-8 sm:h-8 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-xl sm:text-3xl font-sans font-black tracking-tight text-white leading-none">Definições do Sistema</h1>
              <p className="text-zinc-400 font-medium text-sm mt-1.5 flex items-center gap-2">
                Configure suas preferências, acessos e parâmetros da empresa
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col md:flex-row gap-4 md:gap-8">
          {/* Menu Lateral */}
          <aside className="w-full md:w-[260px] shrink-0">
            <div className="grid grid-cols-3 gap-2 md:flex md:flex-col md:gap-2.5 md:sticky top-24 bg-zinc-900/10 p-2 rounded-sm border border-zinc-800/15">
              {abas.map((aba) => {
                const isActive = abaAtiva === aba.id;
                const baseClass = "flex flex-col md:flex-row items-center justify-center md:justify-start gap-1.5 md:gap-3 px-1.5 py-3 md:px-4 md:py-3.5 min-h-[68px] md:min-h-0 rounded-sm font-bold transition-all duration-300 text-center md:text-left leading-tight text-[12px] md:text-[15px] md:whitespace-nowrap group";
                const activeClass = aba.destructive 
                  ? "bg-red-500/10 text-red-500 border border-red-500/10 shadow-[0_0_15px_rgba(239,68,68,0.1)]" 
                  : "bg-indigo-500/10 text-indigo-400 border border-zinc-800 shadow-[0_0_15px_rgba(99,102,241,0.05)]";
                const inactiveClass = "text-zinc-400 hover:text-white hover:bg-zinc-800/60 border border-zinc-800/40 md:border-transparent";
                
                return (
                  <button
                    key={aba.id}
                    onClick={() => handleTabChange(aba.id)}
                    className={`${baseClass} ${isActive ? activeClass : inactiveClass}`}
                  >
                    {aba.icon && (
                      <div className={`p-1.5 rounded-sm shrink-0 transition-colors ${isActive ? (aba.destructive ? 'bg-red-500/10' : 'bg-zinc-800') : 'bg-zinc-800/50 group-hover:bg-zinc-700/50'}`}>
                        <aba.icon className={`w-4 h-4 ${isActive ? "" : "opacity-70"}`} />
                      </div>
                    )}
                    {aba.label}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Área de Conteúdo */}
          <main className="flex-1 min-w-0 bg-zinc-900/40 p-1 md:p-6 rounded-sm border-0 md:border border-zinc-800/60 shadow-sm relative overflow-hidden backdrop-blur-sm">
            <div className="absolute top-0 right-0 w-full h-1 bg-gradient-to-r from-transparent via-zinc-800 to-transparent opacity-50"></div>
            
            <div className="animate-in fade-in duration-300">
              {abaAtiva === 'perfil' && <ConfiguracoesPerfil />}
              {abaAtiva === 'empresa' && <PerfilEmpresa />}
              {abaAtiva === 'maquinas' && <GestaoMaquinas />}
              {abaAtiva === 'produtos' && <CadastroProdutos />}
              {abaAtiva === 'operadores' && <ConfiguracoesOperadores />}
              {abaAtiva === 'seguranca' && <ConfiguracoesSeguranca />}

              {abaAtiva === 'notificacoes' && (
                <Card className="rounded-sm border-zinc-800/60 bg-zinc-900/50 shadow-sm overflow-hidden">
                  <div className="h-2 w-full bg-gradient-to-r from-sky-500 to-indigo-500"></div>
                  <CardHeader className="p-4 sm:p-8 pb-4">
                    <CardTitle className="text-2xl font-bold flex items-center gap-3 text-white">
                      <div className="p-3 bg-sky-500/10 rounded-sm">
                        <Bell className="w-6 h-6 text-sky-400" />
                      </div>
                      Notificações
                    </CardTitle>
                    <CardDescription className="text-zinc-400 text-base mt-2">
                      Configure suas preferências de alertas e avisos do sistema
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-8 pt-4 space-y-4">
                    <div className="flex items-center justify-between gap-4 p-4 sm:p-5 border border-zinc-800 bg-zinc-950/50 rounded-sm hover:border-sky-500/15 transition-colors">
                      <div>
                        <h4 className="font-bold text-white text-lg">Alertas de Produção</h4>
                        <p className="text-sm text-zinc-400 mt-1">Receba notificações dinâmicas sobre atrasos e paradas de máquina</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-6 h-6 shrink-0 accent-sky-500" />
                    </div>
                    <div className="flex items-center justify-between gap-4 p-4 sm:p-5 border border-zinc-800 bg-zinc-950/50 rounded-sm hover:border-sky-500/15 transition-colors">
                      <div>
                        <h4 className="font-bold text-white text-lg">Relatórios Diários</h4>
                        <p className="text-sm text-zinc-400 mt-1">Receba um resumo consolidado das atividades no fim do dia</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-6 h-6 shrink-0 accent-sky-500" />
                    </div>
                  </CardContent>
                </Card>
              )}

              {abaAtiva === 'dados' && (
                <Card className="rounded-sm border-zinc-800/60 bg-zinc-900/50 shadow-sm overflow-hidden">
                  <div className="h-2 w-full bg-gradient-to-r from-emerald-500 to-teal-500"></div>
                  <CardHeader className="p-4 sm:p-8 pb-4">
                    <CardTitle className="text-2xl font-bold flex items-center gap-3 text-white">
                       <div className="p-3 bg-emerald-500/10 rounded-sm">
                        <Database className="w-6 h-6 text-emerald-400" />
                      </div>
                      Armazenamento
                    </CardTitle>
                    <CardDescription className="text-zinc-400 text-base mt-2">Gerencie as informações salvas no banco de dados</CardDescription>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-8 pt-4 space-y-4">
                    <div className="p-6 bg-emerald-500/10 border border-emerald-500/10 rounded-sm flex items-start gap-4">
                      <div className="mt-1">
                        <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-400 font-bold">✓</div>
                      </div>
                      <div>
                        <h3 className="text-emerald-400 font-bold text-lg mb-2">Sincronização Ativa</h3>
                        <p className="text-sm text-emerald-500/80 leading-relaxed font-medium">
                          Seus dados estão sendo sincronizados e salvos com segurança no banco de dados em nuvem.
                          Nenhuma informação é excluída permanentemente — todas as remoções utilizam <i>soft delete</i> para preservar o histórico seguro da sua conta.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {abaAtiva === 'sair' && (
                <Card className="rounded-sm border-red-500/10 bg-red-950/10 shadow-sm overflow-hidden">
                  <div className="h-2 w-full bg-gradient-to-r from-red-500 to-rose-500"></div>
                  <CardHeader className="p-4 sm:p-8 pb-4">
                    <CardTitle className="text-2xl font-bold text-white">Sair do Sistema</CardTitle>
                    <CardDescription className="text-zinc-400 text-base mt-2">Deseja realmente encerrar a sua sessão atual?</CardDescription>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-8 pt-4 pb-8">
                    <Button
                      onClick={handleLogout}
                      className="w-full sm:w-auto h-14 px-8 text-base font-bold bg-red-600 hover:bg-red-700 text-white shadow-sm shadow-red-900/10 rounded-sm transition-all"
                    >
                      <LogOut className="mr-3 h-5 w-5" />
                      Encerrar Sessão
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </main>
        </div>
      </div>
    </DashboardLayout>
  );
}
