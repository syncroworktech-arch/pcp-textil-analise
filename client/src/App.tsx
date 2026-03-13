import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import CopilotButton from "./components/CopilotButton";
import { OrdensProvider } from "./contexts/OrdensContext";
import { ProdutosProvider } from "./contexts/ProdutosContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import Analise from "./pages/Analise";
import Dashboard from "./pages/Dashboard";
import Inicio from "./pages/Inicio";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Landing from "./pages/Landing";
import NovaOrdem from "./pages/NovaOrdem";
import ProgramacaoDiaria from "./pages/ProgramacaoDiaria";
import Configuracoes from "./pages/Configuracoes";
import Montagens from "./pages/Montagens";
import Prioridades from "./pages/Prioridades";
import Paradas from "./pages/Paradas";
import PerfilEmpresa from "./pages/PerfilEmpresa";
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
      <Route path="/" component={Landing} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/app" component={() => <ProtectedRoute component={Inicio} />} />
      <Route path="/dashboard" component={() => <ProtectedRoute component={Dashboard} />} />
      <Route path="/analise" component={() => <ProtectedRoute component={Analise} />} />
      <Route path="/nova-ordem" component={() => <ProtectedRoute component={NovaOrdem} />} />
      <Route path="/programacao-diaria" component={() => <ProtectedRoute component={ProgramacaoDiaria} />} />
      <Route path="/paradas" component={() => <ProtectedRoute component={Paradas} />} />
      <Route path="/config" component={() => <ProtectedRoute component={Configuracoes} />} />
      <Route path="/montagens" component={() => <ProtectedRoute component={Montagens} />} />
      <Route path="/prioridades" component={() => <ProtectedRoute component={Prioridades} />} />
      <Route path="/404" component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function GlobalCopilot() {
  const { isAuthenticated } = useAuth();
  const [location] = useLocation();

  if (!isAuthenticated) return null;

  // Do not show on public routes
  if (['/', '/login', '/register'].includes(location)) return null;

  return (
    <div className="fixed bottom-6 right-6 md:bottom-8 md:right-8 z-50 print:hidden">
      <CopilotButton />
    </div>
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
              <GlobalCopilot />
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
