import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alerta, getCorAlerta, getIconeAlerta } from "@/hooks/useAlertas";
import { AlertCircle, CheckCircle2, Clock, AlertTriangle } from "lucide-react";

interface AlertasPanelProps {
  alertas: Alerta[];
  titulo?: string;
}

export default function AlertasPanel({ alertas, titulo = "ALERTAS E AVISOS" }: AlertasPanelProps) {
  if (alertas.length === 0) {
    return (
      <Card className="brutalist-card border-green-300 bg-green-50 dark:bg-green-900/10">
        <CardHeader className="pb-2">
          <CardTitle className="font-mono text-sm flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            TUDO OK
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="font-mono text-xs text-green-700 dark:text-green-300">
            Nenhum alerta ou aviso no momento
          </p>
        </CardContent>
      </Card>
    );
  }

  const alertasCriticos = alertas.filter(a => a.severidade === "critico");
  const alertasErros = alertas.filter(a => a.severidade === "erro");
  const alertasAvisos = alertas.filter(a => a.severidade === "aviso");

  return (
    <Card className="brutalist-card">
      <CardHeader className="pb-3">
        <CardTitle className="font-mono text-sm">
          {titulo} ({alertas.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {/* Alertas Críticos */}
        {alertasCriticos.length > 0 && (
          <div className="space-y-2">
            <div className="font-mono text-xs font-bold text-red-700 dark:text-red-300">
              🔴 CRÍTICO ({alertasCriticos.length})
            </div>
            {alertasCriticos.map((alerta) => (
              <div
                key={alerta.id}
                className={`border-l-4 border-red-500 p-2 rounded text-xs font-mono ${getCorAlerta(alerta.severidade)}`}
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                  <span>{alerta.mensagem}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Alertas de Erro */}
        {alertasErros.length > 0 && (
          <div className="space-y-2">
            <div className="font-mono text-xs font-bold text-orange-700 dark:text-orange-300">
              🟠 ERRO ({alertasErros.length})
            </div>
            {alertasErros.map((alerta) => (
              <div
                key={alerta.id}
                className={`border-l-4 border-orange-500 p-2 rounded text-xs font-mono ${getCorAlerta(alerta.severidade)}`}
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                  <span>{alerta.mensagem}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Alertas de Aviso */}
        {alertasAvisos.length > 0 && (
          <div className="space-y-2">
            <div className="font-mono text-xs font-bold text-yellow-700 dark:text-yellow-300">
              🟡 AVISO ({alertasAvisos.length})
            </div>
            {alertasAvisos.map((alerta) => (
              <div
                key={alerta.id}
                className={`border-l-4 border-yellow-500 p-2 rounded text-xs font-mono ${getCorAlerta(alerta.severidade)}`}
              >
                <div className="flex items-start gap-2">
                  <Clock className="h-3 w-3 mt-0.5 flex-shrink-0" />
                  <span>{alerta.mensagem}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
