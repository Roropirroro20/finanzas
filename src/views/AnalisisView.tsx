import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { FileText, Sparkles } from 'lucide-react';
import {
  avgRecent,
  getRecommendations,
  getTwelveMonthCumulative,
} from '../lib/calculations';
import { numVal } from '../lib/format';
import { primaryInteractiveProps } from '../lib/motion';
import { useAppPreferences } from '../contexts/AppPreferencesContext';
import { AmountDisplay } from '../components/ui/AmountDisplay';
import { EmptyState } from '../components/ui/EmptyState';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { CumulativeLine } from '../components/charts/CumulativeLine';
import type { FinanceState } from '../types/finance';

interface AnalisisViewProps {
  state: FinanceState;
  monthDate: Date;
  onExportPdf: () => void;
}

export function AnalisisView({ state, monthDate, onExportPdf }: AnalisisViewProps) {
  const { fmtCurrency, privacyMode } = useAppPreferences();
  const prefersReducedMotion = useReducedMotion();
  const inA = useMemo(() => avgRecent(state, monthDate, 'in'), [state, monthDate]);
  const svA = useMemo(() => avgRecent(state, monthDate, 'save'), [state, monthDate]);
  const baseIn = inA.n > 0 ? inA.avg : numVal(state.settings.sueldo);
  const line = useMemo(() => getTwelveMonthCumulative(state, monthDate), [state, monthDate]);
  const recs = useMemo(
    () => getRecommendations(state, monthDate, baseIn, svA, privacyMode),
    [state, monthDate, baseIn, svA, privacyMode]
  );

  return (
    <div>
      <div className="view-head">
        <div>
          <div className="view-eyebrow">Proyección y recomendaciones</div>
          <h1 className="view-title">Análisis</h1>
        </div>
        <motion.button
          type="button"
          className="btn secondary inline"
          onClick={onExportPdf}
          {...primaryInteractiveProps(prefersReducedMotion)}
        >
          <FileText size={14} strokeWidth={2} /> Exportar PDF
        </motion.button>
      </div>

      <div className="bento bento-two">
        <SpotlightCard as="section" className="card">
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
                Promedio mensual: <strong className="num" style={{ color: 'var(--ink)' }}>{fmtCurrency(baseIn)}</strong>{' '}
                ({inA.includesCurrent ? 'este mes' : `últimos ${inA.n} ${inA.n === 1 ? 'mes' : 'meses'}`}).
              </>
            ) : (
              <>Usando tu sueldo referencial de <span className="num">{fmtCurrency(state.settings.sueldo)}</span>. Registra ingresos para afinar.</>
            )}
          </div>
        </SpotlightCard>

        <SpotlightCard as="section" className="card">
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
                Tu promedio actual es <strong style={{ color: 'var(--clay-ink)' }}>negativo</strong>
                {svA.includesCurrent ? ' (basado en este mes)' : ''}. Revisa tus recomendaciones.
              </>
            ) : (
              <>
                Ahorro promedio: <strong className="num" style={{ color: 'var(--ink)' }}>{fmtCurrency(svA.avg)}</strong>/mes
                {svA.includesCurrent ? ' (este mes)' : ''}.
              </>
            )}
          </div>
        </SpotlightCard>
      </div>

      <SpotlightCard as="section" className="card sec-block">
        <div className="card-head">
          <div className="card-title">Saldo acumulado histórico (12 meses)</div>
        </div>
        <CumulativeLine labels={line.labels} values={line.values} />
      </SpotlightCard>

      <SpotlightCard as="section" className="card sec-block">
        <div className="card-head">
          <div className="card-title">Recomendaciones para ti</div>
        </div>
        {recs.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="Aún sin recomendaciones"
            description="Registra ingresos y egresos para recibir orientación personalizada basada en tus cifras."
            compact
          />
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
      </SpotlightCard>
    </div>
  );
}
