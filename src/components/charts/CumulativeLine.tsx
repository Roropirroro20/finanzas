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

Chart.register(LineController, LineElement, PointElement, CategoryScale, LinearScale, Filler, Tooltip);

interface CumulativeLineProps {
  labels: string[];
  values: number[];
}

export function CumulativeLine({ labels, values }: CumulativeLineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart<'line'> | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 0, 240);
    grad.addColorStop(0, 'rgba(15, 122, 86, 0.2)');
    grad.addColorStop(1, 'rgba(15, 122, 86, 0)');

    if (chartRef.current) {
      chartRef.current.data.labels = labels;
      chartRef.current.data.datasets[0].data = values;
      chartRef.current.data.datasets[0].backgroundColor = grad;
      chartRef.current.update();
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
            borderColor: '#0F7A56',
            backgroundColor: grad,
            borderWidth: 2,
            fill: true,
            tension: 0.34,
            pointRadius: 2.5,
            pointHoverRadius: 5,
            pointBackgroundColor: '#0F7A56',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 360 },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#141D18',
            padding: 10,
            cornerRadius: 8,
            bodyFont: { family: 'IBM Plex Mono', size: 12 },
            callbacks: {
              label: (c) => `S/ ${fmt(Number(c.parsed.y))}`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            border: { display: false },
            ticks: { color: '#7C8780', font: { family: 'IBM Plex Mono', size: 9.5 }, maxRotation: 0 },
          },
          y: {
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
  }, [labels, values]);

  useEffect(() => {
    return () => {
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
