import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/_core/hooks/useAuth";
import { LogOut, User, Lock, Bell, Package, FileText, Factory } from "lucide-react";
import CadastroProdutos from "./CadastroProdutos";
import PlanilhasWord from "./PlanilhasWord";
import GestaoMaquinas from "./GestaoMaquinas";

export default function Configuracoes() {
  const { user, logout } = useAuth();
  const [abaAtiva, setAbaAtiva] = useState<'perfil' | 'seguranca' | 'notificacoes' | 'dados' | 'produtos' | 'maquinas' | 'planilhas' | 'sair'>('perfil');

  const handleLogout = async () => {
    await logout();
    window.location.href = "/login";
  };

  const abas = [
    { id: 'perfil' as const, label: 'Perfil', icon: User },
    { id: 'maquinas' as const, label: 'Máquinas', icon: Factory },
    { id: 'produtos' as const, label: 'Produtos', icon: Package },
    { id: 'planilhas' as const, label: 'Planilhas Word', icon: FileText },
    { id: 'seguranca' as const, label: 'Segurança', icon: Lock },
    { id: 'notificacoes' as const, label: 'Notificações', icon: Bell },
    { id: 'dados' as const, label: 'Dados', icon: null },
    { id: 'sair' as const, label: 'Sair', icon: LogOut, destructive: true },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6 sm:space-y-8 p-4 sm:p-6 md:p-8 max-w-5xl mx-auto animate-in fade-in duration-500">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-mono font-bold tracking-tight mb-2">Configurações</h1>
          <p className="text-muted-foreground">Gerencie suas preferências, máquinas e configurações de conta</p>
        </div>

        {/* Abas de Navegação */}
        <div className="flex flex-wrap gap-1 sm:gap-2 border-b-2 border-border pb-3 sm:pb-4 overflow-x-auto">
          {abas.map((aba) => (
            <button
              key={aba.id}
              onClick={() => setAbaAtiva(aba.id)}
              className={`px-2 sm:px-3 md:px-4 py-1.5 sm:py-2 text-xs sm:text-sm md:text-base font-mono font-bold transition-colors whitespace-nowrap ${
                abaAtiva === aba.id
                  ? aba.destructive
                    ? 'text-destructive border-b-2 border-destructive -mb-4 pb-4'
                    : 'text-primary border-b-2 border-primary -mb-4 pb-4'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {aba.icon && <aba.icon className="inline mr-2 h-4 w-4" />}
              {aba.label}
            </button>
          ))}
        </div>

        {/* Conteúdo das Abas */}
        {abaAtiva === 'perfil' && (
          <Card className="brutalist-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Perfil
              </CardTitle>
              <CardDescription>Informações da sua conta</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-lg bg-primary/10 border-2 border-border flex items-center justify-center">
                  <span className="text-2xl font-mono font-bold text-primary">
                    {user?.name?.charAt(0)?.toUpperCase() || "U"}
                  </span>
                </div>
                <div>
                  <h3 className="font-mono font-bold text-lg">{user?.name || "Usuário"}</h3>
                  <p className="text-muted-foreground">{user?.email || "email@exemplo.com"}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {abaAtiva === 'maquinas' && (
          <GestaoMaquinas />
        )}

        {abaAtiva === 'seguranca' && (
          <Card className="brutalist-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="w-5 h-5" />
                Segurança
              </CardTitle>
              <CardDescription>Gerencie a segurança da sua conta</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 border-2 border-border rounded-lg">
                <div>
                  <h4 className="font-mono font-bold">Autenticação</h4>
                  <p className="text-sm text-muted-foreground">Conectado via Manus OAuth</p>
                </div>
                <div className="px-3 py-1 bg-green-100 text-green-800 rounded font-mono text-xs font-bold">
                  ATIVO
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {abaAtiva === 'notificacoes' && (
          <Card className="brutalist-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bell className="w-5 h-5" />
                Notificações
              </CardTitle>
              <CardDescription>Configure suas preferências de notificações</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border-2 border-border rounded-lg">
                <div>
                  <h4 className="font-mono font-bold">Alertas de Produção</h4>
                  <p className="text-sm text-muted-foreground">Receba notificações sobre mudanças de status</p>
                </div>
                <input type="checkbox" defaultChecked className="w-5 h-5" />
              </div>
              <div className="flex items-center justify-between p-4 border-2 border-border rounded-lg">
                <div>
                  <h4 className="font-mono font-bold">Relatórios Diários</h4>
                  <p className="text-sm text-muted-foreground">Receba resumo diário de atividades</p>
                </div>
                <input type="checkbox" defaultChecked className="w-5 h-5" />
              </div>
            </CardContent>
          </Card>
        )}

        {abaAtiva === 'dados' && (
          <Card className="brutalist-card">
            <CardHeader>
              <CardTitle>Dados</CardTitle>
              <CardDescription>Gerencie seus dados</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-blue-50 border-2 border-blue-200 rounded-lg">
                <p className="text-sm text-blue-900">
                  ✓ Seus dados estão sendo sincronizados e salvos com segurança no banco de dados.
                  Nenhuma informação é excluída permanentemente — todas as remoções utilizam soft delete para preservar o histórico.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {abaAtiva === 'produtos' && (
          <CadastroProdutos />
        )}

        {abaAtiva === 'planilhas' && (
          <PlanilhasWord />
        )}

        {abaAtiva === 'sair' && (
          <Card className="brutalist-card border-red-200 bg-red-50/50">
            <CardHeader>
              <CardTitle className="text-red-900">Sair</CardTitle>
              <CardDescription>Encerre sua sessão</CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                onClick={handleLogout}
                variant="destructive"
                className="w-full h-12 font-mono font-bold"
              >
                <LogOut className="mr-2 h-5 w-5" />
                Sair da Conta
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
