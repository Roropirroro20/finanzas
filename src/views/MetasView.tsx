import { useMemo } from 'react';
import { Copy, Plus } from 'lucide-react';
import {
  calcCategoryGoalPacing,
  getMonthTx,
  getPreviousMonthGoalsToCopy,
  spentInCatMonth,
  sumBy,
} from '../lib/calculations';
import { getCat } from '../lib/constants';
import { monthKey } from '../lib/dates';
import { fmt, numVal, round2 } from '../lib/format';
import { AmountDisplay } from '../components/ui/AmountDisplay';
import type { FinanceState, MonthlyGoal, SpecificGoal, ViewId } from '../types/finance';

interface MetasViewProps {
  state: FinanceState;
  monthDate: Date;
  busy: boolean;
  onNavigate: (view: ViewId) => void;
  onNewCatGoal: () => void;
  onEditCatGoal: (goal: MonthlyGoal) => void;
  onDeleteCatGoal: (id: string) => void;
  onCopyPrevGoals: (targetMonthKey: string) => void;
  onNewSpecificGoal: () => void;
  onEditSpecificGoal: (goal: SpecificGoal) => void;
  onAdjustSpecificGoal: (id: string, delta: number) => void;
  onDeleteSpecificGoal: (id: string) => void;
}

export function MetasView({
  state,
  monthDate,
  busy,
  onNavigate,
  onNewCatGoal,
  onEditCatGoal,
  onDeleteCatGoal,
  onCopyPrevGoals,
  onNewSpecificGoal,
  onEditSpecificGoal,
  onAdjustSpecificGoal,
  onDeleteSpecificGoal,
}: MetasViewProps) {
  const mKey = monthKey(monthDate);
  const catGoals = useMemo(
    () => state.monthlyGoals.filter((g) => g.month === mKey),
    [state.monthlyGoals, mKey]
  );
  const copyable = useMemo(
    () => getPreviousMonthGoalsToCopy(state.monthlyGoals, mKey),
    [state.monthlyGoals, mKey]
  );

  const monthTx = useMemo(() => getMonthTx(state.transactions, monthDate), [state.transactions, monthDate]);
  const inn = sumBy(monthTx, 'in');
  const out = sumBy(monthTx, 'out');
  const saved = round2(inn - out);
  const pctTarget = state.settings.budget?.savings || state.goals.generalPct || 20;
  const base = numVal(state.settings.sueldo) > 0 ? numVal(state.settings.sueldo) : inn;
  const targetAmt = round2(base * (pctTarget / 100));
  const pg = targetAmt > 0 ? Math.min(100, Math.round((Math.max(0, saved) / targetAmt) * 100)) : 0;

  const handleCustomAdjust = (g: SpecificGoal) => {
    const raw = window.prompt(
      `Monto a sumar o restar en "${g.name}" (usa signo - para retirar, ej: 150 o -50):`
    );
    if (!raw) return;
    const val = parseFloat(raw);
    if (!Number.isFinite(val) || val === 0) return;
    onAdjustSpecificGoal(g.id, round2(val));
  };

  return (
    <div>
      <div className="view-head">
        <div>
          <div className="view-eyebrow">Límites de gasto y ahorro</div>
          <h1 className="view-title">Metas</h1>
        </div>
      </div>

      {/* Metas de gasto del mes + Pacing */}
      <section className="sec-block">
        <div className="card-head" style={{ marginBottom: 10 }}>
          <div className="card-title">Metas de gasto del mes</div>
          <button type="button" className="btn green inline" onClick={onNewCatGoal}>
            <Plus size={14} /> Nueva meta
          </button>
        </div>

        {copyable.length > 0 && (
          <div className="copy-goals-bar">
            <span>
              Tienes <strong>{copyable.length}</strong>{' '}
              {copyable.length === 1 ? 'meta del mes pasado' : 'metas del mes pasado'} sin copiar a este mes.
            </span>
            <button
              type="button"
              className="btn secondary inline"
              disabled={busy}
              onClick={() => onCopyPrevGoals(mKey)}
            >
              <Copy size={13} /> Copiar metas del mes pasado
            </button>
          </div>
        )}

        {catGoals.length === 0 ? (
          <div className="card empty">
            <div className="empty-text">
              Sin metas de gasto en este mes. Fija límites por categoría para ver tu ritmo diario.
            </div>
          </div>
        ) : (
          <div className="goal-grid">
            {catGoals.map((g) => {
              const cat = getCat(g.category);
              const spent = spentInCatMonth(state.transactions, g.category, mKey);
              const pacing = calcCategoryGoalPacing(spent, g.limit, monthDate);
              const barColor = pacing.over
                ? 'var(--clay)'
                : pacing.nearLimit
                  ? 'var(--amber)'
                  : 'var(--green)';

              return (
                <div key={g.id} className="goal-card">
                  <div className="goal-head">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="cat-icon" style={{ background: `${cat.color}1e` }}>
                        {cat.icon}
                      </div>
                      <div>
                        <div className="goal-name">{cat.name}</div>
                        <div className="goal-target">Límite: S/ {fmt(g.limit)}</div>
                      </div>
                    </div>
                    <div className="goal-pct num" style={{ color: barColor }}>
                      {pacing.pct}%
                    </div>
                  </div>

                  <div className="goal-bar-wrap">
                    <div className="goal-bar">
                      <div style={{ width: `${pacing.barWidth}%`, background: barColor }} />
                    </div>
                    {pacing.isCurrentMonth && (
                      <div
                        className="pacing-mark"
                        style={{ left: `${pacing.pacingPct}%` }}
                        title={`Ritmo ideal hoy: ${pacing.pacingPct}% del mes`}
                      />
                    )}
                  </div>

                  <div className="goal-foot">
                    <span>
                      Gastado: <span className="goal-cur"><AmountDisplay value={spent} /></span>
                    </span>
                    <span className="num">de S/ {fmt(g.limit)}</span>
                  </div>

                  {pacing.isCurrentMonth && (
                    <div className="pacing-hint">
                      <span>Ritmo ideal hoy: <strong className="num">{pacing.pacingPct}%</strong></span>
                      {!pacing.over && (
                        <span>
                          Te queda: <strong className="num">S/ {fmt(pacing.dailyLeft)}/día</strong>
                        </span>
                      )}
                    </div>
                  )}

                  {pacing.over ? (
                    <div className="goal-msg bad">
                      Te pasaste por <strong className="num">S/ {fmt(spent - g.limit)}</strong> de tu límite.
                    </div>
                  ) : pacing.aheadOfPace ? (
                    <div className="goal-msg warn">
                      Vas por encima del ritmo esperado del mes. Te quedan{' '}
                      <strong className="num">S/ {fmt(pacing.remaining)}</strong>.
                    </div>
                  ) : pacing.nearLimit ? (
                    <div className="goal-msg warn">
                      Cerca del límite: quedan <strong className="num">S/ {fmt(pacing.remaining)}</strong>.
                    </div>
                  ) : (
                    <div className="goal-msg ok">
                      Buen ritmo: te quedan <strong className="num">S/ {fmt(pacing.remaining)}</strong>.
                    </div>
                  )}

                  <div className="goal-actions">
                    <button type="button" onClick={() => onEditCatGoal(g)}>Editar</button>
                    <button type="button" className="del" onClick={() => onDeleteCatGoal(g.id)}>Borrar</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Meta general de ahorro */}
      <section className="sec-block" style={{ marginTop: 24 }}>
        <div className="card-head" style={{ marginBottom: 10 }}>
          <div className="card-title">Meta general de ahorro</div>
        </div>
        <div className="goal-card">
          <div className="goal-head">
            <div>
              <div className="goal-name">
                Ahorrar {pctTarget}% {numVal(state.settings.sueldo) > 0 ? 'de tu sueldo' : 'de tus ingresos'}
              </div>
              <div className="goal-target">{pctTarget}% de S/ {fmt(base)} al mes</div>
            </div>
            <div className="goal-pct num" style={{ color: 'var(--green)' }}>{pg}%</div>
          </div>
          <div style={{ fontSize: 28, fontWeight: 500, marginTop: 10 }}>
            <AmountDisplay value={targetAmt} />
          </div>
          <div className="goal-bar-wrap">
            <div className="goal-bar">
              <div style={{ width: `${pg}%`, background: 'var(--amber)' }} />
            </div>
          </div>
          <div className="goal-foot">
            <span>Llevas: <span className="goal-cur"><AmountDisplay value={Math.max(0, saved)} /></span></span>
            <span className="num">de S/ {fmt(targetAmt)}</span>
          </div>
          {inn === 0 && out === 0 ? (
            <div className="goal-msg info">Registra ingresos y gastos para ver tu avance del mes.</div>
          ) : saved < 0 ? (
            <div className="goal-msg bad">
              Gastaste <strong className="num">S/ {fmt(Math.abs(saved))}</strong> más de lo que ingresó este mes.
            </div>
          ) : saved < targetAmt ? (
            <div className="goal-msg warn">
              Te faltan <strong className="num">S/ {fmt(targetAmt - saved)}</strong> para cumplir la meta del mes.
            </div>
          ) : (
            <div className="goal-msg ok">
              ✓ Meta cumplida este mes ({saved > targetAmt ? `+S/ ${fmt(saved - targetAmt)} extra` : 'exacta'}).
            </div>
          )}
          <div className="goal-actions">
            <button type="button" onClick={() => onNavigate('ajustes')}>Ajustar % en Ajustes</button>
          </div>
        </div>
      </section>

      {/* Metas específicas */}
      <section className="sec-block" style={{ marginTop: 24 }}>
        <div className="card-head" style={{ marginBottom: 10 }}>
          <div className="card-title">Metas de ahorro específicas</div>
          <button type="button" className="btn secondary inline" onClick={onNewSpecificGoal}>
            <Plus size={14} /> Nueva
          </button>
        </div>

        {state.goals.specific.length === 0 ? (
          <div className="card empty">
            <div className="empty-text">Sin metas específicas todavía. Crea una para un viaje, laptop o fondo.</div>
          </div>
        ) : (
          <div className="goal-grid">
            {state.goals.specific.map((g) => {
              const p = g.target > 0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
              return (
                <div key={g.id} className="goal-card">
                  <div className="goal-head">
                    <div>
                      <div className="goal-name">
                        {g.name}{' '}
                        {g.currency === 'USD' && g.origTarget && (
                          <span className="tag usd">$ {fmt(g.origTarget)}</span>
                        )}
                      </div>
                      <div className="goal-target">Objetivo: S/ {fmt(g.target)}</div>
                    </div>
                    <div className="goal-pct num" style={{ color: 'var(--green)' }}>{p}%</div>
                  </div>
                  <div className="goal-bar-wrap">
                    <div className="goal-bar">
                      <div style={{ width: `${p}%`, background: 'var(--green)' }} />
                    </div>
                  </div>
                  <div className="goal-foot">
                    <span>Ahorrado: <span className="goal-cur"><AmountDisplay value={g.current} /></span></span>
                    <span className="num">faltan S/ {fmt(Math.max(0, g.target - g.current))}</span>
                  </div>
                  <div className="goal-actions">
                    <button type="button" disabled={busy} onClick={() => onAdjustSpecificGoal(g.id, 50)}>+ S/ 50</button>
                    <button type="button" disabled={busy} onClick={() => onAdjustSpecificGoal(g.id, 100)}>+ S/ 100</button>
                    <button type="button" disabled={busy} onClick={() => handleCustomAdjust(g)}>± Monto</button>
                    <button type="button" onClick={() => onEditSpecificGoal(g)}>Editar</button>
                    <button type="button" className="del" onClick={() => onDeleteSpecificGoal(g.id)}>Borrar</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
