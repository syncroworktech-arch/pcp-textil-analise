import { useState } from 'react';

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

// Dados simulados para diferentes máquinas e períodos
const generateMachineData = (): PerformanceData[] => {
  const machines = ['TEAR-01', 'TEAR-02', 'TEAR-03', 'TEAR-04', 'TEAR-05', 'TEAR-06', 'TEAR-07', 'TEAR-08', 'TEAR-09', 'TEAR-10', 'TEAR-11', 'TEAR-12', 'TEAR-13', 'TEAR-14', 'TEAR-15', 'TEAR-16'];
  const data: PerformanceData[] = [];
  const today = new Date();

  for (let i = 0; i < 30; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    machines.forEach((machine) => {
      const baseEfficiency = 85 + Math.random() * 15;
      const baseOEE = 80 + Math.random() * 15;
      
      data.push({
        id: `${machine}-${dateStr}`,
        machine,
        date: dateStr,
        production: 3500 + Math.random() * 1500,
        planned: 4000,
        efficiency: baseEfficiency,
        oee: baseOEE,
        defectRate: 2 + Math.random() * 3,
        setupTime: 30 + Math.random() * 30,
        downtime: 60 + Math.random() * 120,
      });
    });
  }

  return data;
};

export const usePerformanceFilters = () => {
  const [filters, setFilters] = useState<FilterState>({
    selectedMachines: [],
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
  });

  const [allData] = useState<PerformanceData[]>(generateMachineData());

  const machines = Array.from(new Set(allData.map((d) => d.machine))).sort();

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
    const grouped: Record<string, PerformanceData[]> = {};
    filteredData.forEach((item) => {
      if (!grouped[item.machine]) {
        grouped[item.machine] = [];
      }
      grouped[item.machine].push(item);
    });
    return grouped;
  };

  const getTimeSeriesData = () => {
    const grouped: Record<string, PerformanceData[]> = {};
    filteredData.forEach((item) => {
      if (!grouped[item.date]) {
        grouped[item.date] = [];
      }
      grouped[item.date].push(item);
    });

    return Object.entries(grouped)
      .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
      .map(([date, items]) => ({
        date,
        avgProduction: items.reduce((sum, d) => sum + d.production, 0) / items.length,
        avgEfficiency: items.reduce((sum, d) => sum + d.efficiency, 0) / items.length,
        avgOEE: items.reduce((sum, d) => sum + d.oee, 0) / items.length,
        avgDefectRate: items.reduce((sum, d) => sum + d.defectRate, 0) / items.length,
      }));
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
    filteredData,
    getAggregatedStats,
    getDataByMachine,
    getTimeSeriesData,
  };
};
