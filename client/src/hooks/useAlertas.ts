import { OrdemProducao } from "@/contexts/OrdensContext";
import { useMemo } from "react";

export interface Alerta {
  id: string;
  tipo: "limite_horas" | "conflito_agendamento" | "prazo_proximo";
  severidade: "aviso" | "erro" | "critico";
  mensagem: string;
  ordemId?: number | string;
  tearId?: string;
}

export function useAlertas(ordens: OrdemProducao[], tearId?: string) {
  const alertas = useMemo(() => {
    const listaAlertas: Alerta[] = [];
    const ordensDoTear = tearId 
      ? ordens.filter(o => o.tearAtribuido === tearId)
      : ordens;

    // Calcular total de horas por tear
    const horasPorTear: { [key: string]: number } = {};
    
    ordensDoTear.forEach((ordem) => {
      if (!horasPorTear[ordem.tearAtribuido]) {
        horasPorTear[ordem.tearAtribuido] = 0;
      }

      // Calcular horas da ordem (metros / produção por hora)
      const produtoPorHora = 1200; // Valor padrão, pode ser obtido do produto
      const horas = ordem.metros / produtoPorHora;
      horasPorTear[ordem.tearAtribuido] += horas;
    });

    // Verificar limite de 12 horas por dia
    Object.entries(horasPorTear).forEach(([tear, horas]) => {
      if (horas > 12) {
        listaAlertas.push({
          id: `limite_${tear}`,
          tipo: "limite_horas",
          severidade: "critico",
          mensagem: `${tear}: ${horas.toFixed(1)}h programadas (limite: 12h)`,
          tearId: tear,
        });
      } else if (horas > 11) {
        listaAlertas.push({
          id: `limite_aviso_${tear}`,
          tipo: "limite_horas",
          severidade: "aviso",
          mensagem: `${tear}: ${horas.toFixed(1)}h programadas (próximo ao limite)`,
          tearId: tear,
        });
      }
    });

    // Verificar conflitos de agendamento (data de saída > data de entrega)
    ordensDoTear.forEach((ordem) => {
      const dataSaida = new Date(ordem.dataSaida);
      const dataEntrega = new Date(ordem.dataEntrega);

      if (dataSaida > dataEntrega) {
        listaAlertas.push({
          id: `conflito_${ordem.id}`,
          tipo: "conflito_agendamento",
          severidade: "erro",
          mensagem: `OP ${ordem.op}: Data de saída (${ordem.dataSaida}) após data de entrega (${ordem.dataEntrega})`,
          ordemId: ordem.id,
          tearId: ordem.tearAtribuido,
        });
      }
    });

    // Verificar prazos próximos (entrega em menos de 2 dias)
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    
    ordensDoTear.forEach((ordem) => {
      if (ordem.status !== "CONCLUÍDO" && ordem.status !== "CANCELADA") {
        const dataEntrega = new Date(ordem.dataEntrega);
        dataEntrega.setHours(0, 0, 0, 0);
        
        const diasRestantes = Math.ceil((dataEntrega.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
        
        if (diasRestantes <= 0) {
          listaAlertas.push({
            id: `prazo_vencido_${ordem.id}`,
            tipo: "prazo_proximo",
            severidade: "critico",
            mensagem: `OP ${ordem.op}: PRAZO VENCIDO! Entrega era ${ordem.dataEntrega}`,
            ordemId: ordem.id,
            tearId: ordem.tearAtribuido,
          });
        } else if (diasRestantes <= 2) {
          listaAlertas.push({
            id: `prazo_proximo_${ordem.id}`,
            tipo: "prazo_proximo",
            severidade: "aviso",
            mensagem: `OP ${ordem.op}: Entrega em ${diasRestantes} dia(s)`,
            ordemId: ordem.id,
            tearId: ordem.tearAtribuido,
          });
        }
      }
    });

    return listaAlertas;
  }, [ordens, tearId]);

  return alertas;
}

export function getCorAlerta(severidade: string): string {
  switch (severidade) {
    case "critico":
      return "bg-red-100 dark:bg-red-900/15 border-red-300 text-red-800 dark:text-red-200";
    case "erro":
      return "bg-orange-100 dark:bg-orange-900/15 border-orange-300 text-orange-800 dark:text-orange-200";
    case "aviso":
      return "bg-yellow-100 dark:bg-yellow-900/15 border-yellow-300 text-yellow-800 dark:text-yellow-200";
    default:
      return "bg-blue-100 dark:bg-blue-900/15 border-blue-300 text-blue-800 dark:text-blue-200";
  }
}

export function getIconeAlerta(tipo: string): string {
  switch (tipo) {
    case "limite_horas":
      return "⏱️";
    case "conflito_agendamento":
      return "⚠️";
    case "prazo_proximo":
      return "📅";
    default:
      return "ℹ️";
  }
}
