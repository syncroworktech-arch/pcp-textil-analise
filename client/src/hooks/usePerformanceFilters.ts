import { useState, useMemo } from 'react';
import { useOrdens } from '@/contexts/OrdensContext';
import { getTodosTeares } from '@/data/teares';

export interface PerformanceData {
  id: string;
  machine: string;
  date: string;
  production: number;
  planned: number;
  efficiency: number;
  oee: number;
  defectRate: number;
  setupTime: number;
  downtime: number;
}

export interface FilterState {
  selectedMachines: string[];
  startDate: string;
  endDate: string;
}

export const usePerformanceFilters = () => {
  const { ordens } = useOrdens();
  const teares = getTodosTeares();

  const [filters, setFilters] = useState<FilterState>({
    selectedMachines: [],
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });

  // Gerar dados de performance baseado em ordens reais
  const allData = useMemo(() => {
    const data: PerformanceData[] = [];
    const today = new Date();

    // Para cada tear
    teares.forEach((tear) => {
      // Para cada dia nos últimos 30 dias
      for (let i = 0; i < 30; i++) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];

        // Ordens deste tear
        const ordensDoTear = ordens.filter(o => o.tearAtribuido === tear.id);
        
        // Ordens concluídas neste dia (simulado)
        const ordensConcluidasNoDia = ordensDoTear.filter(o => {
          const dataSaida = new Date(o.dataSaida);
          const dataFormatada = dataSaida.toISOString().split('T')[0];
          return dataFormatada === dateStr && o.status === 'CONCLUÍDO';
        });

        // Calcular produção real
        const producaoReal = ordensConcluidasNoDia.reduce((sum, o) => sum + o.metros, 0);
        
        // Planejado = bocas * velocidade média * 8 horas
        const velocidadeMedia = tear.bocas * 500; // metros por tear por dia
        const planejado = velocidadeMedia;

        // Eficiência = (produção real / planejado) * 100
        const efficiency = planejado > 0 ? Math.min((producaoReal / planejado) * 100, 100) : 0;

        // OEE = Eficiência * 0.95 (considerando pequenas perdas)
        const oee = efficiency * 0.95;

        // Taxa de defeitos (simulada entre 0.5% e 3%)
        const defectRate = 0.5 + Math.random() * 2.5;

        // Tempo de setup (minutos) - baseado em número de trocas
        const trocas = ordensConcluidasNoDia.length;
        const setupTime = trocas > 0 ? 15 + (trocas - 1) * 10 : 0;

        // Downtime (minutos) - tempo parado
        const downtime = producaoReal === 0 ? 480 : Math.max(0, 480 - (producaoReal / 10));

        data.push({
          id: `${tear.id}-${dateStr}`,
          machine: `TEAR-${tear.numero}`,
          date: dateStr,
          production: producaoReal,
          planned: planejado,
          efficiency: efficiency,
          oee: oee,
          defectRate: defectRate,
          setupTime: setupTime,
          downtime: downtime,
        });
      }
    });

    return data;
  }, [ordens, teares]);

  const machines = Array.from(new Set(allData.map((d) => d.machine))).sort((a, b) => {
    // Extrair o número do tear (ex: "TEAR-03" -> 3)
    const numA = parseInt(a.replace(/\D/g, ''), 10);
    const numB = parseInt(b.replace(/\D/g, ''), 10);
    return numA - numB;
  });

  const filteredData = allData.filter((item) => {
    const machineMatch =
      filters.selectedMachines.length === 0 ||
      filters.selectedMachines.includes(item.machine);
    const dateMatch =
      item.date >= filters.startDate && item.date <= filters.endDate;
    return machineMatch && dateMatch;
  });

  const getAggregatedStats = () => {
    if (filteredData.length === 0) {
      return {
        avgEfficiency: 0,
        avgOEE: 0,
        avgDefectRate: 0,
        totalProduction: 0,
        avgSetupTime: 0,
        avgDowntime: 0,
      };
    }

    return {
      avgEfficiency:
        filteredData.reduce((sum, d) => sum + d.efficiency, 0) /
        filteredData.length,
      avgOEE:
        filteredData.reduce((sum, d) => sum + d.oee, 0) / filteredData.length,
      avgDefectRate:
        filteredData.reduce((sum, d) => sum + d.defectRate, 0) /
        filteredData.length,
      totalProduction: filteredData.reduce((sum, d) => sum + d.production, 0),
      avgSetupTime:
        filteredData.reduce((sum, d) => sum + d.setupTime, 0) /
        filteredData.length,
      avgDowntime:
        filteredData.reduce((sum, d) => sum + d.downtime, 0) /
        filteredData.length,
    };
  };

  const getDataByMachine = () => {
    const machineMap = new Map<string, PerformanceData[]>();

    filteredData.forEach((item) => {
      if (!machineMap.has(item.machine)) {
        machineMap.set(item.machine, []);
      }
      machineMap.get(item.machine)!.push(item);
    });

    return Array.from(machineMap.entries()).map(([machine, data]) => {
      const avgEfficiency = data.reduce((sum, d) => sum + d.efficiency, 0) / data.length;
      const avgOEE = data.reduce((sum, d) => sum + d.oee, 0) / data.length;
      const totalProduction = data.reduce((sum, d) => sum + d.production, 0);
      const avgDefectRate = data.reduce((sum, d) => sum + d.defectRate, 0) / data.length;

      return {
        machine,
        avgEfficiency: Math.round(avgEfficiency * 10) / 10,
        avgOEE: Math.round(avgOEE * 10) / 10,
        totalProduction: Math.round(totalProduction),
        avgDefectRate: Math.round(avgDefectRate * 10) / 10,
      };
    });
  };

  const getTimeSeriesData = () => {
    const dateMap = new Map<string, any>();

    filteredData.forEach((item) => {
      if (!dateMap.has(item.date)) {
        dateMap.set(item.date, {
          date: item.date,
          production: 0,
          planned: 0,
          efficiency: 0,
          count: 0,
        });
      }

      const entry = dateMap.get(item.date)!;
      entry.production += item.production;
      entry.planned += item.planned;
      entry.efficiency += item.efficiency;
      entry.count += 1;
    });

    return Array.from(dateMap.values())
      .map((entry) => ({
        date: entry.date,
        production: Math.round(entry.production),
        planned: Math.round(entry.planned),
        efficiency: Math.round((entry.efficiency / entry.count) * 10) / 10,
      }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  };

  const updateFilters = (newFilters: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
  };

  const toggleMachine = (machine: string) => {
    setFilters((prev) => ({
      ...prev,
      selectedMachines: prev.selectedMachines.includes(machine)
        ? prev.selectedMachines.filter((m) => m !== machine)
        : [...prev.selectedMachines, machine],
    }));
  };

  const selectAllMachines = () => {
    setFilters((prev) => ({
      ...prev,
      selectedMachines: machines,
    }));
  };

  const clearMachines = () => {
    setFilters((prev) => ({
      ...prev,
      selectedMachines: [],
    }));
  };

  return {
    filters,
    updateFilters,
    toggleMachine,
    selectAllMachines,
    clearMachines,
    machines,
    getAggregatedStats,
    getDataByMachine,
    getTimeSeriesData,
  };
};
