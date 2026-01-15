import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { OrdensProvider } from "./contexts/OrdensContext";
import { ProdutosProvider } from "./contexts/ProdutosContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import Analise from "./pages/Analise";
import Dashboard from "./pages/Dashboard";
import Inicio from "./pages/Inicio";
import Login from "./pages/Login";
import NovaOrdem from "./pages/NovaOrdem";
import Performance from "./pages/Performance";
import Praticas from "./pages/Praticas";
import ProgramacaoDiaria from "./pages/ProgramacaoDiaria";
import Relatorio from "./pages/Relatorio";
import Configuracoes from "./pages/Configuracoes";
import Montagens from "./pages/Montagens";
import Prioridades from "./pages/Prioridades";
import { useAuth } from "./_core/hooks/useAuth";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { isAuthenticated, loading } = useAuth();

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

  if (!isAuthenticated) {
    return <Login />;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/" component={() => <ProtectedRoute component={Inicio} />} />
      <Route path="/dashboard" component={() => <ProtectedRoute component={Dashboard} />} />
      <Route path="/analise" component={() => <ProtectedRoute component={Analise} />} />
      <Route path="/nova-ordem" component={() => <ProtectedRoute component={NovaOrdem} />} />
      <Route path="/programacao-diaria" component={() => <ProtectedRoute component={ProgramacaoDiaria} />} />
      <Route path="/performance" component={() => <ProtectedRoute component={Performance} />} />
      <Route path="/relatorio" component={() => <ProtectedRoute component={Relatorio} />} />
      <Route path="/praticas" component={() => <ProtectedRoute component={Praticas} />} />
      <Route path="/config" component={() => <ProtectedRoute component={Configuracoes} />} />
      <Route path="/montagens" component={() => <ProtectedRoute component={Montagens} />} />
      <Route path="/prioridades" component={() => <ProtectedRoute component={Prioridades} />} />
      <Route path="/404" component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <ProdutosProvider>
          <OrdensProvider>
            <TooltipProvider>
              <Toaster />
              <Router />
            </TooltipProvider>
          </OrdensProvider>
        </ProdutosProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
