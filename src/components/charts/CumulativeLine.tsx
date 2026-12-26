import { useEffect, useRef } from 'react';
import {
  CategoryScale,
  Chart,
  Filler,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { fmt, fmtShort } from '../../lib/format';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';

Chart.register(LineController, LineElement, PointElement, CategoryScale, LinearScale, Filler, Tooltip);

interface CumulativeLineProps {
  labels: string[];
  values: number[];
}

export function CumulativeLine({ labels, values }: CumulativeLineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart<'line'> | null>(null);
  const { resolvedTheme, privacyMode } = useAppPreferences();
  const isDark = resolvedTheme === 'dark';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const lineColor = isDark ? '#34C78F' : '#0F7A56';
    const tickColor = isDark ? '#88988E' : '#67726B';
    const gridColor = isDark ? '#222C26' : '#ECEFE9';
    const tooltipBg = isDark ? '#1A241F' : '#141D18';
    const tooltipBorder = isDark ? '#2F3E36' : 'rgba(255,255,255,0.08)';

    const grad = ctx.createLinearGradient(0, 0, 0, 240);
    grad.addColorStop(0, isDark ? 'rgba(52, 199, 143, 0.24)' : 'rgba(15, 122, 86, 0.2)');
    grad.addColorStop(1, isDark ? 'rgba(52, 199, 143, 0)' : 'rgba(15, 122, 86, 0)');

    if (chartRef.current) {
      const chart = chartRef.current;
      chart.data.labels = labels;
      chart.data.datasets[0].data = values;
      chart.data.datasets[0].borderColor = lineColor;
      chart.data.datasets[0].backgroundColor = grad;
      const ds = chart.data.datasets[0] as unknown as { pointBackgroundColor?: string };
      ds.pointBackgroundColor = lineColor;
      if (chart.options.plugins?.tooltip) {
        chart.options.plugins.tooltip.backgroundColor = tooltipBg;
        chart.options.plugins.tooltip.borderColor = tooltipBorder;
        if (chart.options.plugins.tooltip.callbacks) {
          chart.options.plugins.tooltip.callbacks.label = (c) =>
            privacyMode ? 'S/ ••••' : `S/ ${fmt(Number(c.parsed.y))}`;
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
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Acumulado histórico',
            data: values,
            borderColor: lineColor,
            backgroundColor: grad,
            borderWidth: 2,
            fill: true,
            tension: 0.34,
            pointRadius: 2.5,
            pointHoverRadius: 5,
            pointBackgroundColor: lineColor,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: { left: 8, right: 8, top: 6, bottom: 0 } },
        animation: { duration: 280 },
        plugins: {
          legend: { display: false },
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
              label: (c) => (privacyMode ? 'S/ ••••' : `S/ ${fmt(Number(c.parsed.y))}`),
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { color: tickColor, font: { family: 'IBM Plex Mono', size: 9.5 }, maxRotation: 0 },
          },
          y: {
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
  }, [labels, values, isDark, privacyMode]);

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
    <div className="chart-wrap tall">
      <canvas ref={canvasRef} />
    </div>
  );
}
