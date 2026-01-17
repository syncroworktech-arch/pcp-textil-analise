import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/_core/hooks/useAuth";
  import { LogOut, User, Lock, Bell, Package, FileText } from "lucide-react";
  import CadastroProdutos from "./CadastroProdutos";
  import PlanilhasWord from "./PlanilhasWord";

export default function Configuracoes() {
  const { user, logout } = useAuth();
  const [abaAtiva, setAbaAtiva] = useState<'perfil' | 'seguranca' | 'notificacoes' | 'dados' | 'produtos' | 'planilhas' | 'sair'>('perfil');

  const handleLogout = async () => {
    await logout();
    window.location.href = "/login";
  };

  return (
    <DashboardLayout>
      <div className="space-y-8 p-8 max-w-4xl mx-auto animate-in fade-in duration-500">
        {/* Header */}
        <div>
          <h1 className="text-4xl font-mono font-bold tracking-tight mb-2">Configurações</h1>
          <p className="text-muted-foreground">Gerencie suas preferências e configurações de conta</p>
        </div>

        {/* Abas de Navegação */}
        <div className="flex flex-wrap gap-2 border-b-2 border-border pb-4">
          <button
            onClick={() => setAbaAtiva('perfil')}
            className={`px-4 py-2 font-mono font-bold transition-colors ${
              abaAtiva === 'perfil'
                ? 'text-primary border-b-2 border-primary -mb-4 pb-4'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <User className="inline mr-2 h-4 w-4" />
            Perfil
          </button>
          <button
            onClick={() => setAbaAtiva('seguranca')}
            className={`px-4 py-2 font-mono font-bold transition-colors ${
              abaAtiva === 'seguranca'
                ? 'text-primary border-b-2 border-primary -mb-4 pb-4'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Lock className="inline mr-2 h-4 w-4" />
            Segurança
          </button>
          <button
            onClick={() => setAbaAtiva('notificacoes')}
            className={`px-4 py-2 font-mono font-bold transition-colors ${
              abaAtiva === 'notificacoes'
                ? 'text-primary border-b-2 border-primary -mb-4 pb-4'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Bell className="inline mr-2 h-4 w-4" />
            Notificações
          </button>
          <button
            onClick={() => setAbaAtiva('dados')}
            className={`px-4 py-2 font-mono font-bold transition-colors ${
              abaAtiva === 'dados'
                ? 'text-primary border-b-2 border-primary -mb-4 pb-4'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Dados
          </button>
          <button
            onClick={() => setAbaAtiva('produtos')}
            className={`px-4 py-2 font-mono font-bold transition-colors ${
              abaAtiva === 'produtos'
                ? 'text-primary border-b-2 border-primary -mb-4 pb-4'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Package className="inline mr-2 h-4 w-4" />
            Produtos
          </button>
          <button
            onClick={() => setAbaAtiva('planilhas')}
            className={`px-4 py-2 font-mono font-bold transition-colors ${
              abaAtiva === 'planilhas'
                ? 'text-primary border-b-2 border-primary -mb-4 pb-4'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <FileText className="inline mr-2 h-4 w-4" />
            Planilhas em Word
          </button>
          <button
            onClick={() => setAbaAtiva('sair')}
            className={`px-4 py-2 font-mono font-bold transition-colors ${
              abaAtiva === 'sair'
                ? 'text-destructive border-b-2 border-destructive -mb-4 pb-4'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <LogOut className="inline mr-2 h-4 w-4" />
            Sair
          </button>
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
