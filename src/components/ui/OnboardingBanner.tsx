import { Check } from 'lucide-react';
import { formatMonthFull } from '../../lib/dates';
import { useAppPreferences } from '../../contexts/AppPreferencesContext';

interface OnboardingBannerProps {
  isFirstRun: boolean;
  monthDate: Date;
  step1Done: boolean;
  step2Done: boolean;
  step3Done: boolean;
  historicalCumulative: number;
  pendingFixedMonth: number;
  onOpenSettings: () => void;
  onAddMovement: () => void;
  onAddFixed: () => void;
}

export function OnboardingBanner({
  isFirstRun,
  monthDate,
  step1Done,
  step2Done,
  step3Done,
  historicalCumulative,
  pendingFixedMonth,
  onOpenSettings,
  onAddMovement,
  onAddFixed,
}: OnboardingBannerProps) {
  const { fmtCurrency } = useAppPreferences();

  if (isFirstRun) {
    return (
      <div className="card sec-block">
        <div className="card-title" style={{ marginBottom: 4 }}>Empieza en 3 pasos</div>
        <div style={{ fontSize: 13, color: 'var(--ink-2)', lineHeight: 1.5 }}>
          Configura lo básico para que tu balance mensual, metas y vencimientos sean precisos desde hoy.
        </div>
        <div className="onb-list">
          <div className={`onb-step ${step1Done ? 'done' : ''}`}>
            <div className="onb-num">{step1Done ? <Check size={14} strokeWidth={2.6} /> : '1'}</div>
            <div className="onb-body">
              <div className="onb-title">Sueldo y saldo inicial</div>
              <div className="onb-desc">Define tu sueldo referencial y con cuánto dinero empiezas (opcional).</div>
            </div>
            <button type="button" className="btn secondary inline" onClick={onOpenSettings}>
              Configurar
            </button>
          </div>
          <div className={`onb-step ${step2Done ? 'done' : ''}`}>
            <div className="onb-num">{step2Done ? <Check size={14} strokeWidth={2.6} /> : '2'}</div>
            <div className="onb-body">
              <div className="onb-title">Registra tu primer movimiento</div>
              <div className="onb-desc">Anota un ingreso o egreso para activar tus gráficos y métricas.</div>
            </div>
            <button type="button" className="btn green inline" onClick={onAddMovement}>
              + Agregar
            </button>
          </div>
          <div className={`onb-step ${step3Done ? 'done' : ''}`}>
            <div className="onb-num">{step3Done ? <Check size={14} strokeWidth={2.6} /> : '3'}</div>
            <div className="onb-body">
              <div className="onb-title">Agrega tus gastos fijos</div>
              <div className="onb-desc">Suscripciones, servicios o cuotas para controlar vencimientos.</div>
            </div>
            <button type="button" className="btn secondary inline" onClick={onAddFixed}>
              Nuevo fijo
            </button>
          </div>
        </div>
      </div>
    );
  }

  const notes: string[] = [];
  if (historicalCumulative > 0) {
    notes.push(`Acumulado histórico: ${fmtCurrency(historicalCumulative)}.`);
  }
  if (pendingFixedMonth > 0) {
    notes.push(`Tienes ${fmtCurrency(pendingFixedMonth)} en gastos fijos pendientes este mes.`);
  }
  if (notes.length === 0) {
    notes.push('Anota tu primer ingreso o gasto de este periodo para ver el desglose.');
  }

  return (
    <div className="card sec-block">
      <div className="empty-month-banner">
        <div>
          <div className="emb-title">Sin movimientos en {formatMonthFull(monthDate)}</div>
          <div className="emb-sub">{notes.join(' ')}</div>
        </div>
        <button type="button" className="btn green inline" onClick={onAddMovement}>
          + Registrar movimiento
        </button>
      </div>
    </div>
  );
}
