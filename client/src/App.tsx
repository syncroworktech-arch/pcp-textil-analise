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
import Home from "./pages/Home";
import NovaOrdem from "./pages/NovaOrdem";
import Performance from "./pages/Performance";
import Praticas from "./pages/Praticas";
import ProgramacaoDiaria from "./pages/ProgramacaoDiaria";
import Relatorio from "./pages/Relatorio";
function Router() {
  // make sure to consider if you need authentication for certain routes
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/analise" component={Analise} />
      <Route path="/nova-ordem" component={NovaOrdem} />
      <Route path="/programacao-diaria" component={ProgramacaoDiaria} />
      <Route path="/performance" component={Performance} />
      <Route path="/relatorio" component={Relatorio} />
      <Route path="/praticas" component={Praticas} />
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
