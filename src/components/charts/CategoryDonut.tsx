import { useEffect, useRef } from 'react';
import {
  ArcElement,
  Chart,
  DoughnutController,
  Tooltip,
} from 'chart.js';
import { fmt, fmtShort } from '../../lib/format';
import type { CategoryBreakdownItem } from '../../types/finance';

Chart.register(DoughnutController, ArcElement, Tooltip);

interface CategoryDonutProps {
  items: CategoryBreakdownItem[];
  total: number;
}

export function CategoryDonut({ items, total }: CategoryDonutProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart<'doughnut'> | null>(null);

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

    if (chartRef.current) {
      chartRef.current.data.labels = labels;
      chartRef.current.data.datasets[0].data = values;
      chartRef.current.data.datasets[0].backgroundColor = colors;
      chartRef.current.update();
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
            borderColor: '#FFFFFF',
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
            backgroundColor: '#141D18',
            padding: 10,
            cornerRadius: 8,
            titleFont: { family: 'Inter', size: 12 },
            bodyFont: { family: 'IBM Plex Mono', size: 12 },
            callbacks: {
              label: (ctx) => ` S/ ${fmt(Number(ctx.parsed))}`,
            },
          },
        },
      },
    });
  }, [items]);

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
        <div className="dc-val num">S/ {fmtShort(total)}</div>
      </div>
    </div>
  );
}
