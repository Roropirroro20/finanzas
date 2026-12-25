import { useMemo } from 'react';
import {
  avgRecent,
  getRecommendations,
  getTwelveMonthCumulative,
} from '../lib/calculations';
import { fmt, numVal } from '../lib/format';
import { AmountDisplay } from '../components/ui/AmountDisplay';
import { CumulativeLine } from '../components/charts/CumulativeLine';
import type { FinanceState } from '../types/finance';

interface AnalisisViewProps {
  state: FinanceState;
  monthDate: Date;
}

export function AnalisisView({ state, monthDate }: AnalisisViewProps) {
  const inA = useMemo(() => avgRecent(state, monthDate, 'in'), [state, monthDate]);
  const svA = useMemo(() => avgRecent(state, monthDate, 'save'), [state, monthDate]);
  const baseIn = inA.n > 0 ? inA.avg : numVal(state.settings.sueldo);
  const line = useMemo(() => getTwelveMonthCumulative(state, monthDate), [state, monthDate]);
  const recs = useMemo(() => getRecommendations(state, monthDate, baseIn, svA), [state, monthDate, baseIn, svA]);

  return (
    <div>
      <div className="view-head">
        <div>
          <div className="view-eyebrow">Proyección y recomendaciones</div>
          <h1 className="view-title">Análisis</h1>
        </div>
      </div>

      <div className="bento bento-two">
        <section className="card">
          <div className="card-title" style={{ marginBottom: 4 }}>Proyección de ingresos</div>
          <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
            Si mantienes tu ingreso promedio mensual:
          </div>
          <div className="proj-grid">
            <div className="proj-cell">
              <div className="p-lbl">3 meses</div>
              <div className="p-val"><AmountDisplay value={baseIn * 3} /></div>
            </div>
            <div className="proj-cell">
              <div className="p-lbl">6 meses</div>
              <div className="p-val"><AmountDisplay value={baseIn * 6} /></div>
            </div>
            <div className="proj-cell">
              <div className="p-lbl">12 meses</div>
              <div className="p-val"><AmountDisplay value={baseIn * 12} /></div>
            </div>
          </div>
          <div className="proj-note">
            {inA.n > 0 ? (
              <>
                Promedio mensual: <strong className="num" style={{ color: 'var(--ink)' }}>S/ {fmt(baseIn)}</strong>{' '}
                ({inA.includesCurrent ? 'este mes' : `últimos ${inA.n} ${inA.n === 1 ? 'mes' : 'meses'}`}).
              </>
            ) : (
              <>Usando tu sueldo referencial de S/ {fmt(state.settings.sueldo)}. Registra ingresos para afinar.</>
            )}
          </div>
        </section>

        <section className="card">
          <div className="card-title" style={{ marginBottom: 4 }}>Proyección de ahorro</div>
          <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
            Cuánto acumularías manteniendo tu ritmo actual:
          </div>
          <div className="proj-grid">
            <div className="proj-cell">
              <div className="p-lbl">3 meses</div>
              <div className="p-val"><AmountDisplay value={svA.avg * 3} signed /></div>
            </div>
            <div className="proj-cell">
              <div className="p-lbl">6 meses</div>
              <div className="p-val"><AmountDisplay value={svA.avg * 6} signed /></div>
            </div>
            <div className="proj-cell">
              <div className="p-lbl">12 meses</div>
              <div className="p-val"><AmountDisplay value={svA.avg * 12} signed /></div>
            </div>
          </div>
          <div className="proj-note">
            {svA.n === 0 ? (
              'Registra movimientos para proyectar tu ahorro.'
            ) : svA.avg <= 0 ? (
              <>
                Tu promedio actual es <strong style={{ color: 'var(--clay)' }}>negativo</strong>
                {svA.includesCurrent ? ' (basado en este mes)' : ''}. Revisa tus recomendaciones.
              </>
            ) : (
              <>
                Ahorro promedio: <strong className="num" style={{ color: 'var(--ink)' }}>S/ {fmt(svA.avg)}</strong>/mes
                {svA.includesCurrent ? ' (este mes)' : ''}.
              </>
            )}
          </div>
        </section>
      </div>

      <section className="card sec-block">
        <div className="card-head">
          <div className="card-title">Saldo acumulado histórico (12 meses)</div>
        </div>
        <CumulativeLine labels={line.labels} values={line.values} />
      </section>

      <section className="card sec-block">
        <div className="card-head">
          <div className="card-title">Recomendaciones para ti</div>
        </div>
        {recs.length === 0 ? (
          <div className="empty">
            <div className="empty-text">Registra ingresos y gastos para recibir recomendaciones personalizadas.</div>
          </div>
        ) : (
          <div>
            {recs.map((r, i) => (
              <div key={`${r.title}-${i}`} className="rec-item">
                <div className={`rec-icon ${r.tone}`}>{r.icon}</div>
                <div>
                  <div className="rec-title">{r.title}</div>
                  <div className="rec-text">{r.text}</div>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="disclaimer">
          Orientación educativa basada en tus cifras registradas, no constituye asesoría financiera personalizada.
        </div>
      </section>
    </div>
  );
}
