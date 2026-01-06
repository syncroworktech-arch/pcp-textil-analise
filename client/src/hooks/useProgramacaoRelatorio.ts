import { useState } from 'react';

export interface OrdemProducao {
  op: string;
  client: string;
  product: string;
  qty: number;
  status: 'CONCLUÍDO' | 'EM PRODUÇÃO' | 'MONTAGEM' | 'AGUARDANDO';
  startDate: string;
  endDate: string;
  notes?: string;
}

export interface MaquinaInfo {
  id: string;
  name: string;
  type: string;
  capacity: string;
  orders: OrdemProducao[];
}

// Dados simulados de máquinas
const machinesDatabase: Record<string, MaquinaInfo> = {
  'TEAR-01': {
    id: 'TEAR-01',
    name: 'Chinesa 6 bocas até 55mm',
    type: 'Tear Chinesa',
    capacity: '25 m/h',
    orders: [
      {
        op: '14960',
        client: 'USAFLEX',
        product: 'Elástico 30mm Turmalina',
        qty: 250,
        status: 'CONCLUÍDO',
        startDate: '11/12',
        endDate: '12/12',
      },
      {
        op: '14958',
        client: 'USAFLEX',
        product: 'Elástico 30mm Preto',
        qty: 300,
        status: 'EM PRODUÇÃO',
        startDate: '11/12',
        endDate: '15/12',
      },
      {
        op: '14959',
        client: 'USAFLEX',
        product: 'Elástico 30mm Sienna',
        qty: 140,
        status: 'EM PRODUÇÃO',
        startDate: '11/12',
        endDate: '12/12',
      },
      {
        op: '14834',
        client: 'USAFLEX',
        product: 'Elástico 30mm Baunilha',
        qty: 375,
        status: 'AGUARDANDO',
        startDate: '02/12',
        endDate: '05/12',
      },
    ],
  },
  'TEAR-02': {
    id: 'TEAR-02',
    name: 'Chinesa 8 bocas até 45mm',
    type: 'Tear Chinesa',
    capacity: '30 m/h',
    orders: [
      {
        op: '14961',
        client: 'USAFLEX',
        product: 'Elástico 30mm Whisky',
        qty: 184,
        status: 'MONTAGEM',
        startDate: '12/12',
        endDate: '15/12',
      },
      {
        op: '14962',
        client: 'USAFLEX',
        product: 'Elástico 30mm Blush',
        qty: 220,
        status: 'AGUARDANDO',
        startDate: '16/12',
        endDate: '18/12',
      },
    ],
  },
  'TEAR-03': {
    id: 'TEAR-03',
    name: 'Ivasa 8 bocas 35mm',
    type: 'Tear Ivasa',
    capacity: '28 m/h',
    orders: [
      {
        op: '14850',
        client: 'RIZLLEP',
        product: 'Fita 15mm Preto',
        qty: 500,
        status: 'EM PRODUÇÃO',
        startDate: '10/12',
        endDate: '12/12',
      },
      {
        op: '14851',
        client: 'RIZLLEP',
        product: 'Fita 15mm Branco',
        qty: 400,
        status: 'AGUARDANDO',
        startDate: '13/12',
        endDate: '15/12',
      },
    ],
  },
  'TEAR-04': {
    id: 'TEAR-04',
    name: 'Ivasa 6 bocas até 45mm',
    type: 'Tear Ivasa',
    capacity: '26 m/h',
    orders: [
      {
        op: '14863',
        client: 'BEIRA RIO',
        product: 'Elástico 9mm Praia',
        qty: 1000,
        status: 'EM PRODUÇÃO',
        startDate: '01/12',
        endDate: '05/12',
      },
      {
        op: '14864',
        client: 'BEIRA RIO',
        product: 'Elástico 9mm Coral',
        qty: 800,
        status: 'AGUARDANDO',
        startDate: '06/12',
        endDate: '10/12',
      },
    ],
  },
  'TEAR-05': {
    id: 'TEAR-05',
    name: 'Ivasa 8 bocas até 35mm',
    type: 'Tear Ivasa',
    capacity: '27 m/h',
    orders: [
      {
        op: '14767',
        client: 'RIZLLEP',
        product: 'Plástico 10mm Hortencia',
        qty: 375,
        status: 'AGUARDANDO',
        startDate: '04/12',
        endDate: '05/12',
      },
    ],
  },
  'TEAR-06': {
    id: 'TEAR-06',
    name: 'Chinesa 10 bocas até 27mm',
    type: 'Tear Chinesa',
    capacity: '32 m/h',
    orders: [
      {
        op: '14863',
        client: 'BEIRA RIO',
        product: 'Elástico 9mm Praia',
        qty: 1000,
        status: 'EM PRODUÇÃO',
        startDate: '01/12',
        endDate: '05/12',
      },
    ],
  },
};

export const useProgramacaoRelatorio = () => {
  const [selectedMachines, setSelectedMachines] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );

  const machines = Object.keys(machinesDatabase).sort();

  const getMachineInfo = (machineId: string): MaquinaInfo | undefined => {
    return machinesDatabase[machineId];
  };

  const getAllMachinesInfo = (): MaquinaInfo[] => {
    return machines.map((id) => machinesDatabase[id]);
  };

  const getSelectedMachinesInfo = (): MaquinaInfo[] => {
    if (selectedMachines.length === 0) {
      return getAllMachinesInfo();
    }
    return selectedMachines
      .map((id) => machinesDatabase[id])
      .filter((m) => m !== undefined);
  };

  const toggleMachine = (machineId: string) => {
    setSelectedMachines((prev) =>
      prev.includes(machineId)
        ? prev.filter((m) => m !== machineId)
        : [...prev, machineId]
    );
  };

  const selectAllMachines = () => {
    setSelectedMachines(machines);
  };

  const clearMachines = () => {
    setSelectedMachines([]);
  };

  const generateHTMLReport = (machineInfo: MaquinaInfo): string => {
    const now = new Date();
    const dateStr = now.toLocaleDateString('pt-BR');
    const timeStr = now.toLocaleTimeString('pt-BR');

    let html = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Programação ${machineInfo.id}</title>
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          
          body {
            font-family: Arial, sans-serif;
            background: white;
            color: #1a1a1a;
            line-height: 1.6;
          }
          
          @media print {
            body {
              margin: 0.5in;
            }
            .no-print {
              display: none;
            }
          }
          
          .container {
            max-width: 8.5in;
            margin: 0 auto;
            padding: 20px;
          }
          
          .header {
            text-align: center;
            margin-bottom: 20px;
            border-bottom: 3px solid #000;
            padding-bottom: 10px;
          }
          
          .header h1 {
            font-size: 20px;
            font-weight: bold;
            margin-bottom: 5px;
          }
          
          .header h2 {
            font-size: 16px;
            color: #2E75B6;
            font-weight: bold;
            margin-bottom: 5px;
          }
          
          .header p {
            font-size: 11px;
            font-style: italic;
            color: #666;
          }
          
          .machine-info {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 10px;
            margin-bottom: 20px;
            font-size: 11px;
          }
          
          .info-box {
            border: 2px solid #000;
            padding: 8px;
            text-align: center;
          }
          
          .info-box strong {
            display: block;
            font-size: 10px;
            margin-bottom: 3px;
          }
          
          .info-box span {
            display: block;
            font-weight: bold;
          }
          
          .section-title {
            font-size: 12px;
            font-weight: bold;
            color: #2E75B6;
            margin-top: 15px;
            margin-bottom: 10px;
          }
          
          table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
            font-size: 10px;
          }
          
          table th {
            background-color: #2E75B6;
            color: white;
            padding: 8px;
            text-align: left;
            border: 1px solid #000;
            font-weight: bold;
          }
          
          table td {
            padding: 8px;
            border: 1px solid #000;
          }
          
          table tr:nth-child(even) {
            background-color: #f9f9f9;
          }
          
          .status-concluido {
            background-color: #C6EFCE;
            font-weight: bold;
          }
          
          .status-producao {
            background-color: #B4C7E7;
            font-weight: bold;
          }
          
          .status-montagem {
            background-color: #FFEB9C;
            font-weight: bold;
          }
          
          .status-aguardando {
            background-color: #FFC7CE;
            font-weight: bold;
          }
          
          .notes-box {
            border: 2px solid #000;
            padding: 10px;
            min-height: 80px;
            margin-bottom: 20px;
            font-size: 11px;
          }
          
          .footer {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 20px;
            margin-top: 30px;
            font-size: 10px;
            border-top: 2px solid #000;
            padding-top: 10px;
          }
          
          .footer-item {
            text-align: center;
          }
          
          .footer-item strong {
            display: block;
            margin-bottom: 5px;
          }
          
          .signature-line {
            border-top: 1px solid #000;
            margin-top: 20px;
            padding-top: 5px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>PROGRAMAÇÃO DE PRODUÇÃO</h1>
            <h2>${machineInfo.id} - ${machineInfo.name}</h2>
            <p>Data: ${dateStr} | Hora: ${timeStr}</p>
          </div>
          
          <div class="machine-info">
            <div class="info-box">
              <strong>MÁQUINA</strong>
              <span>${machineInfo.id}</span>
            </div>
            <div class="info-box">
              <strong>TIPO</strong>
              <span>${machineInfo.type}</span>
            </div>
            <div class="info-box">
              <strong>CAPACIDADE</strong>
              <span>${machineInfo.capacity}</span>
            </div>
            <div class="info-box">
              <strong>STATUS</strong>
              <span>DISPONÍVEL</span>
            </div>
          </div>
          
          <div class="section-title">ORDENS DE PRODUÇÃO</div>
          <table>
            <thead>
              <tr>
                <th style="width: 5%;">SEQ</th>
                <th style="width: 8%;">OP</th>
                <th style="width: 15%;">CLIENTE</th>
                <th style="width: 35%;">PRODUTO</th>
                <th style="width: 10%;">QTD (m)</th>
                <th style="width: 15%;">PERÍODO</th>
                <th style="width: 12%;">STATUS</th>
              </tr>
            </thead>
            <tbody>
    `;

    machineInfo.orders.forEach((order, idx) => {
      const statusClass = `status-${order.status.toLowerCase().replace(' ', '-')}`;
      html += `
        <tr>
          <td>${idx + 1}</td>
          <td>${order.op}</td>
          <td>${order.client}</td>
          <td>${order.product}</td>
          <td>${order.qty}</td>
          <td>${order.startDate} a ${order.endDate}</td>
          <td class="${statusClass}">${order.status}</td>
        </tr>
      `;
    });

    html += `
            </tbody>
          </table>
          
          <div class="section-title">OBSERVAÇÕES E ANOTAÇÕES</div>
          <div class="notes-box"></div>
          
          <div class="footer">
            <div class="footer-item">
              <strong>Assinado por:</strong>
              <div class="signature-line"></div>
            </div>
            <div class="footer-item">
              <strong>Data:</strong>
              <div class="signature-line"></div>
            </div>
            <div class="footer-item">
              <strong>Hora:</strong>
              <div class="signature-line"></div>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;

    return html;
  };

  const printReport = (machineInfo: MaquinaInfo) => {
    const html = generateHTMLReport(machineInfo);
    const printWindow = window.open('', '', 'width=800,height=600');
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
      }, 250);
    }
  };

  const downloadReport = (machineInfo: MaquinaInfo) => {
    const html = generateHTMLReport(machineInfo);
    const element = document.createElement('a');
    element.setAttribute(
      'href',
      'data:text/html;charset=utf-8,' + encodeURIComponent(html)
    );
    element.setAttribute(
      'download',
      `Programacao_${machineInfo.id}_${new Date().toISOString().split('T')[0]}.html`
    );
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return {
    machines,
    selectedMachines,
    selectedDate,
    toggleMachine,
    selectAllMachines,
    clearMachines,
    setSelectedDate,
    getMachineInfo,
    getAllMachinesInfo,
    getSelectedMachinesInfo,
    printReport,
    downloadReport,
  };
};
