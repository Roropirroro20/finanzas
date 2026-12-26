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
import { useAppPreferences } from '../../contexts/AppPreferencesContext';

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
  const { resolvedTheme, privacyMode } = useAppPreferences();
  const isDark = resolvedTheme === 'dark';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const incomeColor = isDark ? '#22B57D' : '#0F7A56';
    const expenseColor = isDark ? '#EA7A5E' : '#C24D30';
    const tickColor = isDark ? '#88988E' : '#67726B';
    const gridColor = isDark ? '#222C26' : '#ECEFE9';
    const legendColor = isDark ? '#B8C5BD' : '#46524A';
    const tooltipBg = isDark ? '#1A241F' : '#141D18';
    const tooltipBorder = isDark ? '#2F3E36' : 'rgba(255,255,255,0.08)';

    if (chartRef.current) {
      const chart = chartRef.current;
      chart.data.labels = labels;
      chart.data.datasets[0].data = incomes;
      chart.data.datasets[0].backgroundColor = incomeColor;
      chart.data.datasets[1].data = expenses;
      chart.data.datasets[1].backgroundColor = expenseColor;
      if (chart.options.plugins?.legend?.labels) {
        chart.options.plugins.legend.labels.color = legendColor;
      }
      if (chart.options.plugins?.tooltip) {
        chart.options.plugins.tooltip.backgroundColor = tooltipBg;
        chart.options.plugins.tooltip.borderColor = tooltipBorder;
        if (chart.options.plugins.tooltip.callbacks) {
          chart.options.plugins.tooltip.callbacks.label = (ctx) =>
            privacyMode
              ? `${ctx.dataset.label}: S/ ••••`
              : `${ctx.dataset.label}: S/ ${fmt(Number(ctx.parsed.y))}`;
        }
      }
      const xScale = chart.options.scales?.x;
      const yScale = chart.options.scales?.y;
      if (xScale?.ticks) xScale.ticks.color = tickColor;
      if (yScale?.ticks) {
        yScale.ticks.color = tickColor;
        yScale.ticks.callback = (v) => (privacyMode ? '••••' : `S/ ${fmtShort(Number(v))}`);
      }
      if (yScale?.grid) yScale.grid.color = gridColor;
      chart.update('none');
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
            backgroundColor: incomeColor,
            borderRadius: 6,
            barPercentage: 0.66,
            categoryPercentage: 0.62,
            maxBarThickness: 32,
          },
          {
            label: 'Egresos',
            data: expenses,
            backgroundColor: expenseColor,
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
        layout: { padding: { left: 10, right: 6, top: 6, bottom: 0 } },
        animation: { duration: 280 },
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 8,
              boxHeight: 8,
              usePointStyle: true,
              color: legendColor,
              padding: 14,
              font: { family: 'Inter', size: 11.5 },
            },
          },
          tooltip: {
            backgroundColor: tooltipBg,
            borderColor: tooltipBorder,
            borderWidth: 1,
            padding: 10,
            cornerRadius: 8,
            titleColor: '#F1F5F2',
            bodyColor: '#F1F5F2',
            bodyFont: { family: 'IBM Plex Mono', size: 12 },
            callbacks: {
              label: (ctx) =>
                privacyMode
                  ? `${ctx.dataset.label}: S/ ••••`
                  : `${ctx.dataset.label}: S/ ${fmt(Number(ctx.parsed.y))}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { color: tickColor, font: { family: 'Inter', size: 11 } },
          },
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: gridColor },
            ticks: {
              color: tickColor,
              padding: 6,
              font: { family: 'IBM Plex Mono', size: 10 },
              callback: (v) => (privacyMode ? '••••' : `S/ ${fmtShort(Number(v))}`),
            },
          },
        },
      },
    });
  }, [labels, incomes, expenses, isDark, privacyMode]);

  useEffect(() => {
    let active = true;
    document.fonts?.ready.then(() => {
      if (active) chartRef.current?.resize();
    });
    return () => {
      active = false;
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
