import { useEffect, useRef } from 'react';
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { fmt, fmtShort } from '../../lib/format';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

interface CashflowBarsProps {
  labels: string[];
  incomes: number[];
  expenses: number[];
  wide?: boolean;
}

export function CashflowBars({ labels, incomes, expenses, wide = false }: CashflowBarsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart<'bar'> | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartRef.current) {
      chartRef.current.data.labels = labels;
      chartRef.current.data.datasets[0].data = incomes;
      chartRef.current.data.datasets[1].data = expenses;
      chartRef.current.update();
      return;
    }

    chartRef.current = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Ingresos',
            data: incomes,
            backgroundColor: '#0F7A56',
            borderRadius: 6,
            barPercentage: 0.66,
            categoryPercentage: 0.62,
            maxBarThickness: 32,
          },
          {
            label: 'Egresos',
            data: expenses,
            backgroundColor: '#C24D30',
            borderRadius: 6,
            barPercentage: 0.66,
            categoryPercentage: 0.62,
            maxBarThickness: 32,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 360 },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 8,
              boxHeight: 8,
              usePointStyle: true,
              color: '#4A554E',
              padding: 14,
              font: { family: 'Inter', size: 11.5 },
            },
          },
          tooltip: {
            backgroundColor: '#141D18',
            padding: 10,
            cornerRadius: 8,
            bodyFont: { family: 'IBM Plex Mono', size: 12 },
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: S/ ${fmt(Number(ctx.parsed.y))}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { color: '#7C8780', font: { family: 'Inter', size: 11 } },
          },
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: '#ECEFE9' },
            ticks: {
              color: '#7C8780',
              font: { family: 'IBM Plex Mono', size: 10 },
              callback: (v) => `S/ ${fmtShort(Number(v))}`,
            },
          },
        },
      },
    });
  }, [labels, incomes, expenses]);

  useEffect(() => {
    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, []);

  return (
    <div className={`chart-wrap ${wide ? 'cashflow-wide' : ''}`}>
      <canvas ref={canvasRef} />
    </div>
  );
}
