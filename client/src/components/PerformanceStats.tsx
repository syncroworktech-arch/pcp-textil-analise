import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, CheckCircle, Clock, Zap } from "lucide-react";

interface PerformanceStatsProps {
  avgEfficiency: number;
  avgOEE: number;
  avgDefectRate: number;
  totalProduction: number;
  avgSetupTime: number;
  avgDowntime: number;
}

export default function PerformanceStats({
  avgEfficiency,
  avgOEE,
  avgDefectRate,
  totalProduction,
  avgSetupTime,
  avgDowntime,
}: PerformanceStatsProps) {
  const getStatusColor = (value: number, thresholds: { good: number; warning: number }) => {
    if (value >= thresholds.good) return 'success';
    if (value >= thresholds.warning) return 'warning';
    return 'danger';
  };

  const stats = [
    {
      title: 'OEE MÉDIO',
      value: avgOEE.toFixed(1),
      unit: '%',
      icon: Zap,
      status: getStatusColor(avgOEE, { good: 85, warning: 75 }),
      target: '>85%',
    },
    {
      title: 'EFICIÊNCIA',
      value: avgEfficiency.toFixed(1),
      unit: '%',
      icon: CheckCircle,
      status: getStatusColor(avgEfficiency, { good: 90, warning: 80 }),
      target: '>90%',
    },
    {
      title: 'TAXA DE DEFEITOS',
      value: avgDefectRate.toFixed(2),
      unit: '%',
      icon: AlertTriangle,
      status: avgDefectRate < 3 ? 'success' : avgDefectRate < 5 ? 'warning' : 'danger',
      target: '<3%',
    },
    {
      title: 'PRODUÇÃO TOTAL',
      value: (totalProduction / 1000).toFixed(1),
      unit: 'k metros',
      icon: Clock,
      status: 'info',
      target: '—',
    },
    {
      title: 'SETUP MÉDIO',
      value: avgSetupTime.toFixed(0),
      unit: 'min',
      icon: Clock,
      status: avgSetupTime < 45 ? 'success' : avgSetupTime < 60 ? 'warning' : 'danger',
      target: '<45 min',
    },
    {
      title: 'TEMPO PARADO',
      value: avgDowntime.toFixed(0),
      unit: 'min',
      icon: AlertTriangle,
      status: avgDowntime < 120 ? 'success' : avgDowntime < 180 ? 'warning' : 'danger',
      target: '<2h',
    },
  ];

  const getStatusBgColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-green-100 dark:bg-green-900/15 border-green-300 dark:border-green-700';
      case 'warning':
        return 'bg-yellow-100 dark:bg-yellow-900/15 border-yellow-300 dark:border-yellow-700';
      case 'danger':
        return 'bg-red-100 dark:bg-red-900/15 border-red-300 dark:border-red-700';
      default:
        return 'bg-blue-100 dark:bg-blue-900/15 border-blue-300 dark:border-blue-700';
    }
  };

  const getStatusTextColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'text-green-800 dark:text-green-300';
      case 'warning':
        return 'text-yellow-800 dark:text-yellow-300';
      case 'danger':
        return 'text-red-800 dark:text-red-300';
      default:
        return 'text-blue-800 dark:text-blue-300';
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {stats.map((stat, index) => (
        <Card
          key={index}
          className={`brutalist-card border-2 transition-all ${getStatusBgColor(stat.status)}`}
        >
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold">{stat.title}</span>
              <stat.icon className={`h-4 w-4 ${getStatusTextColor(stat.status)}`} />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-mono font-bold">{stat.value}</span>
              <span className="text-sm font-mono text-muted-foreground">{stat.unit}</span>
            </div>
            <div className="flex justify-between items-center mt-3 text-xs font-mono">
              <span className="text-muted-foreground">Meta: {stat.target}</span>
              <span className={`font-bold ${getStatusTextColor(stat.status)}`}>
                {stat.status === 'success'
                  ? '✓ OK'
                  : stat.status === 'warning'
                  ? '⚠ ATENÇÃO'
                  : stat.status === 'danger'
                  ? '✗ CRÍTICO'
                  : '—'}
              </span>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
