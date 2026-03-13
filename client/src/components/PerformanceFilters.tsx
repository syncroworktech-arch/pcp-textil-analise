import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FilterState } from "@/hooks/usePerformanceFilters";
import { CheckSquare2, Filter, Square, X } from "lucide-react";

interface PerformanceFiltersProps {
  machines: string[];
  filters: FilterState;
  onMachineToggle: (machine: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  onDateChange: (field: 'startDate' | 'endDate', value: string) => void;
}

export default function PerformanceFilters({
  machines,
  filters,
  onMachineToggle,
  onSelectAll,
  onClearAll,
  onDateChange,
}: PerformanceFiltersProps) {
  const allSelected = machines.length > 0 && filters.selectedMachines.length === machines.length;
  const someSelected = filters.selectedMachines.length > 0 && !allSelected;

  return (
    <Card className="brutalist-card">
      <CardHeader>
        <CardTitle className="font-mono flex items-center gap-2">
          <Filter className="h-5 w-5" />
          FILTROS DE ANÁLISE
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Filtro de Máquinas */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label className="font-mono font-bold text-sm">MÁQUINAS</Label>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={onSelectAll}
                className="h-7 px-2 font-mono text-xs border-border"
              >
                Todas
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={onClearAll}
                className="h-7 px-2 font-mono text-xs border-border"
              >
                Limpar
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {machines.map((machine) => (
              <button
                key={machine}
                onClick={() => onMachineToggle(machine)}
                className={`flex items-center gap-2 p-3 border-2 transition-all text-sm font-mono ${
                  filters.selectedMachines.includes(machine)
                    ? 'border-primary bg-primary/10 text-primary font-bold'
                    : 'border-border bg-card text-foreground hover:border-primary/50'
                }`}
              >
                {filters.selectedMachines.includes(machine) ? (
                  <CheckSquare2 className="h-4 w-4" />
                ) : (
                  <Square className="h-4 w-4" />
                )}
                {machine}
              </button>
            ))}
          </div>

          {filters.selectedMachines.length > 0 && (
            <div className="text-xs font-mono text-muted-foreground bg-secondary/30 p-2 border border-border">
              {filters.selectedMachines.length} máquina(s) selecionada(s)
            </div>
          )}
        </div>

        {/* Separador */}
        <div className="h-px bg-border" />

        {/* Filtro de Período */}
        <div className="space-y-3">
          <Label className="font-mono font-bold text-sm">PERÍODO</Label>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-mono text-muted-foreground">Data Inicial</label>
              <Input
                type="date"
                value={filters.startDate}
                onChange={(e) => onDateChange('startDate', e.target.value)}
                className="brutalist-input h-10 text-sm font-mono"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-mono text-muted-foreground">Data Final</label>
              <Input
                type="date"
                value={filters.endDate}
                onChange={(e) => onDateChange('endDate', e.target.value)}
                className="brutalist-input h-10 text-sm font-mono"
              />
            </div>
          </div>

          <div className="text-xs font-mono text-muted-foreground bg-secondary/30 p-2 border border-border">
            {new Date(filters.startDate).toLocaleDateString('pt-BR')} até{' '}
            {new Date(filters.endDate).toLocaleDateString('pt-BR')}
          </div>
        </div>

        {/* Resumo de Filtros Ativos */}
        {(filters.selectedMachines.length > 0) && (
          <div className="border-t-2 border-border pt-4">
            <div className="text-xs font-mono text-muted-foreground mb-2">FILTROS ATIVOS:</div>
            <div className="flex flex-wrap gap-2">
              {filters.selectedMachines.map((machine) => (
                <div
                  key={machine}
                  className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 border border-primary text-primary text-xs font-mono"
                >
                  {machine}
                  <button
                    onClick={() => onMachineToggle(machine)}
                    className="hover:text-primary/70"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
