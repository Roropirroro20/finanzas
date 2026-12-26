import { useEffect, useRef } from 'react';
import {
  ArcElement,
  Chart,
  DoughnutController,
  Tooltip,
} from 'chart.js';
import { fmt, fmtShort } from '../../lib/format';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';
import type { CategoryBreakdownItem } from '../../types/finance';

Chart.register(DoughnutController, ArcElement, Tooltip);

interface CategoryDonutProps {
  items: CategoryBreakdownItem[];
  total: number;
}

export function CategoryDonut({ items, total }: CategoryDonutProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart<'doughnut'> | null>(null);
  const { resolvedTheme, privacyMode } = useAppPreferences();
  const isDark = resolvedTheme === 'dark';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || items.length === 0) {
      chartRef.current?.destroy();
      chartRef.current = null;
      return;
    }

    const labels = items.map((i) => i.name);
    const values = items.map((i) => i.amount);
    const colors = items.map((i) => i.color);
    const borderColor = isDark ? '#131916' : '#FFFFFF';
    const tooltipBg = isDark ? '#1A241F' : '#141D18';
    const tooltipBorder = isDark ? '#2F3E36' : 'rgba(255,255,255,0.08)';

    if (chartRef.current) {
      const chart = chartRef.current;
      chart.data.labels = labels;
      chart.data.datasets[0].data = values;
      chart.data.datasets[0].backgroundColor = colors;
      chart.data.datasets[0].borderColor = borderColor;
      if (chart.options.plugins?.tooltip) {
        chart.options.plugins.tooltip.backgroundColor = tooltipBg;
        chart.options.plugins.tooltip.borderColor = tooltipBorder;
        if (chart.options.plugins.tooltip.callbacks) {
          chart.options.plugins.tooltip.callbacks.label = (ctx) =>
            privacyMode ? ' S/ ••••' : ` S/ ${fmt(Number(ctx.parsed))}`;
        }
      }
      chart.update('none');
      return;
    }

    chartRef.current = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: colors,
            borderWidth: 2,
            borderColor,
            hoverOffset: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%',
        animation: { duration: 360 },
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
            titleFont: { family: 'Inter', size: 12 },
            bodyFont: { family: 'IBM Plex Mono', size: 12 },
            callbacks: {
              label: (ctx) => (privacyMode ? ' S/ ••••' : ` S/ ${fmt(Number(ctx.parsed))}`),
            },
          },
        },
      },
    });
  }, [items, isDark, privacyMode]);

  useEffect(() => {
    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="donut-wrap">
      <canvas ref={canvasRef} />
      <div className="donut-center">
        <div className="dc-lbl">Egresos</div>
        <div className={`dc-val num ${privacyMode ? 'amt-masked' : ''}`}>
          {privacyMode ? 'S/ ••••' : `S/ ${fmtShort(total)}`}
        </div>
      </div>
    </div>
  );
}
