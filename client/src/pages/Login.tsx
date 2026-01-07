import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { useEffect } from "react";
import { useLocation } from "wouter";

export default function Login() {
  const { isAuthenticated, loading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (isAuthenticated && !loading) {
      setLocation("/");
    }
  }, [isAuthenticated, loading, setLocation]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-secondary/20">
      <div className="w-full max-w-md px-6">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary rounded-lg mb-6">
            <span className="text-2xl font-bold text-primary-foreground">T</span>
          </div>
          <h1 className="text-4xl font-mono font-bold tracking-tight mb-2">
            PCP TEXTIL
          </h1>
          <p className="text-lg text-muted-foreground">
            Sistema de Otimização de Produção
          </p>
        </div>

        <div className="bg-card border-2 border-border rounded-lg p-8 shadow-lg">
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-mono font-bold mb-2">Bem-vindo</h2>
              <p className="text-muted-foreground">
                Faça login para acessar o sistema de programação de produção
              </p>
            </div>

            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Você será redirecionado para o portal de autenticação Manus
              </p>
              <Button
                onClick={() => {
                  window.location.href = getLoginUrl();
                }}
                className="w-full h-12 text-base font-mono font-bold"
              >
                Entrar com Google
              </Button>
            </div>

            <div className="pt-6 border-t border-border">
              <p className="text-xs text-muted-foreground text-center">
                Seus dados serão salvos com segurança e sincronizados em todos os seus dispositivos
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-primary mb-1">📊</div>
            <p className="text-xs text-muted-foreground">Programação</p>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-primary mb-1">💾</div>
            <p className="text-xs text-muted-foreground">Persistência</p>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-primary mb-1">🔒</div>
            <p className="text-xs text-muted-foreground">Segurança</p>
          </div>
        </div>
      </div>
    </div>
  );
}
