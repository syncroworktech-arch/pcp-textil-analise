import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, BarChart3, CheckCircle2, Download, FileSpreadsheet, LayoutDashboard } from "lucide-react";
import { Link } from "wouter";

export default function Home() {
  // The userAuth hooks provides authentication state
  // To implement login/logout functionality, simply call logout() or redirect to getLoginUrl()
  let { user, loading, error, isAuthenticated, logout } = useAuth();

  return (
    <DashboardLayout>
      <div className="space-y-8 animate-in fade-in duration-500">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-2 border-border bg-card shadow-[8px_8px_0px_0px_var(--color-border)]">
          <div className="absolute inset-0 z-0">
            <img 
              src="https://files.manuscdn.com/user_upload_by_module/session_file/310519663281706194/jstYoAjcSHuAgpvi.jpg" 
              alt="Fábrica Têxtil" 
              className="w-full h-full object-cover opacity-20 grayscale mix-blend-multiply"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/90 to-transparent" />
          </div>
          
          <div className="relative z-10 p-4 sm:p-6 md:p-12 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-2 sm:px-3 py-1 mb-4 sm:mb-6 border-2 border-primary bg-primary/10 text-primary font-mono text-xs font-bold uppercase tracking-wider">
              <span className="w-2 h-2 bg-primary rounded-full animate-pulse" />
              Análise Concluída
            </div>
            
            <h1 className="text-2xl sm:text-4xl md:text-6xl font-mono font-bold tracking-tight mb-4 sm:mb-6 text-foreground">
              OTIMIZAÇÃO PCP <br />
              <span className="text-primary bg-primary/10 px-2">INDÚSTRIA TÊXTIL</span>
            </h1>
            
            <p className="text-sm sm:text-base md:text-lg text-muted-foreground mb-6 sm:mb-8 max-w-xl leading-relaxed">
              Análise completa da sua programação de produção com sugestões de melhorias baseadas em Lean Manufacturing e modelo de gestão profissional.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/dashboard">
                <Button className="brutalist-btn h-12 px-8 text-base">
                  <LayoutDashboard className="mr-2 h-5 w-5" />
                  Ver Dashboard
                </Button>
              </Link>
              <Link href="/analise">
                <Button variant="outline" className="h-12 px-8 text-base border-2 border-border font-mono font-bold hover:bg-secondary">
                  Ver Análise Detalhada
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Quick Stats / Highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-6">
          <Card className="brutalist-card group hover:-translate-y-1 transition-transform duration-300">
            <CardHeader className="pb-2">
              <CardTitle className="font-mono text-lg flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-primary" />
                DIAGNÓSTICO
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4 text-sm">
                Análise da planilha atual identificou oportunidades críticas de melhoria em rastreabilidade e controle visual.
              </p>
              <div className="flex items-center gap-2 text-xs font-mono font-bold text-primary">
                <span>+18 COLUNAS SUGERIDAS</span>
                <ArrowRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
              </div>
            </CardContent>
          </Card>

          <Card className="brutalist-card group hover:-translate-y-1 transition-transform duration-300">
            <CardHeader className="pb-2">
              <CardTitle className="font-mono text-lg flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" />
                MODELO PRO
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4 text-sm">
                Novo modelo desenvolvido com base em KPIs de mercado: OEE, Lead Time e Taxa de Ocupação.
              </p>
              <div className="flex items-center gap-2 text-xs font-mono font-bold text-primary">
                <span>DASHBOARD INTEGRADO</span>
                <ArrowRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
              </div>
            </CardContent>
          </Card>

          <Card className="brutalist-card group hover:-translate-y-1 transition-transform duration-300">
            <CardHeader className="pb-2">
              <CardTitle className="font-mono text-lg flex items-center gap-2">
                <Download className="h-5 w-5 text-primary" />
                ENTREGÁVEIS
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-4 text-sm">
                Acesse o relatório completo e baixe o modelo de planilha profissional pronto para uso.
              </p>
              <div className="flex items-center gap-2 text-xs font-mono font-bold text-primary">
                <span>DOWNLOAD DISPONÍVEL</span>
                <ArrowRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Benefits Section (Required by prompt) */}
        <section className="py-6 sm:py-8 border-t-2 border-border">
          <h2 className="font-mono font-bold text-lg sm:text-2xl mb-4 sm:mb-6 flex items-center gap-3">
            <span className="w-4 h-4 bg-primary block" />
            OBJETIVOS ALCANÇADOS
          </h2>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-8">
            <div className="flex flex-col gap-3">
              <div className="w-10 sm:w-12 h-10 sm:h-12 border-2 border-border bg-secondary flex items-center justify-center mb-2 shadow-[4px_4px_0px_0px_var(--color-border)]">
                <span className="font-mono font-bold text-lg sm:text-xl">A</span>
              </div>
              <h3 className="font-mono font-bold text-base sm:text-lg">Exploração Intuitiva</h3>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Interface visual que transforma dados brutos em insights claros, permitindo navegar pela produção de forma natural e lógica.
              </p>
            </div>
            
            <div className="flex flex-col gap-3">
              <div className="w-10 sm:w-12 h-10 sm:h-12 border-2 border-border bg-secondary flex items-center justify-center mb-2 shadow-[4px_4px_0px_0px_var(--color-border)]">
                <span className="font-mono font-bold text-lg sm:text-xl">B</span>
              </div>
              <h3 className="font-mono font-bold text-base sm:text-lg">Análise de Tendências</h3>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Visualização gráfica de KPIs históricos e futuros para identificar padrões, gargalos e oportunidades de melhoria.
              </p>
            </div>
            
            <div className="flex flex-col gap-3">
              <div className="w-10 sm:w-12 h-10 sm:h-12 border-2 border-border bg-secondary flex items-center justify-center mb-2 shadow-[4px_4px_0px_0px_var(--color-border)]">
                <span className="font-mono font-bold text-lg sm:text-xl">C</span>
              </div>
              <h3 className="font-mono font-bold text-base sm:text-lg">Compartilhamento Fácil</h3>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Estrutura digital que permite salvar relatórios, exportar modelos e compartilhar informações vitais com toda a equipe.
              </p>
            </div>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}
