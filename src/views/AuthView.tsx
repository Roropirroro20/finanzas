import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CalendarCheck2, Check, Layers, Moon, RefreshCw, Sun } from 'lucide-react';
import {
  isFirebaseConfigured,
  missingFirebaseEnvVars,
  signInWithGoogle,
} from '../lib/firebase';
import {
  AUTH_DEFAULT_MONTH_INDEX,
  AUTH_DUE_INTERNET_AMOUNT,
  AUTH_PREVIEW_MONTHS,
  calcAuthInstallmentPreview,
  calcAuthPreviewSummary,
  type AuthInstallmentTerm,
} from '../lib/authPreview';
import { fmt } from '../lib/format';
import { useCountUp } from '../hooks/useCountUp';
import {
  CHART_SPRING,
  EASE_OUT_EXPO,
  PILL_LAYOUT,
  TAP_PRIMARY,
  primaryInteractiveProps,
} from '../lib/motion';
import { useAppPreferences } from '../contexts/AppPreferencesContext';
import { WaveReveal } from '../components/auth/WaveReveal';

const INSTALLMENT_TERMS: AuthInstallmentTerm[] = [3, 6, 12];

function splitFormattedAmount(value: number): { whole: string; dec: string } {
  const formatted = fmt(value);
  const dot = formatted.lastIndexOf('.');
  if (dot === -1) return { whole: formatted, dec: '00' };
  return {
    whole: formatted.slice(0, dot),
    dec: formatted.slice(dot + 1),
  };
}

export function AuthView() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeMonthIdx, setActiveMonthIdx] = useState(AUTH_DEFAULT_MONTH_INDEX);
  const [internetPaid, setInternetPaid] = useState(false);
  const [instTerm, setInstTerm] = useState<AuthInstallmentTerm>(6);
  const [instWithInterest, setInstWithInterest] = useState(false);
  const [interacted, setInteracted] = useState(false);

  const { resolvedTheme, toggleDarkMode } = useAppPreferences();
  const prefersReducedMotion = useReducedMotion();

  const isDevAuthPreview =
    import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview') === 'auth';

  const canSignIn = isFirebaseConfigured || isDevAuthPreview;

  const markInteracted = () => {
    setInteracted((prev) => (prev ? prev : true));
  };

  const summary = calcAuthPreviewSummary(activeMonthIdx, internetPaid);
  const instPreview = calcAuthInstallmentPreview(instTerm, instWithInterest);

  const animatedBalance = useCountUp(summary.balance, 320);
  const animatedIncome = useCountUp(summary.income, 300);
  const animatedExpense = useCountUp(summary.expense, 300);
  const animatedMonthlyFee = useCountUp(instPreview.monthlyPayment, 280);

  const balParts = splitFormattedAmount(animatedBalance);

  const handleSignIn = async () => {
    setError('');
    if (isDevAuthPreview && !isFirebaseConfigured) {
      setError('Vista previa local: configura las variables VITE_FIREBASE_* para iniciar sesión con Google.');
      return;
    }
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'No se pudo iniciar sesión.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const reveal = prefersReducedMotion
    ? { initial: false, animate: { opacity: 1, y: 0 }, transition: { duration: 0 } }
    : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 } };

  return (
    <WaveReveal theme={resolvedTheme}>
      <main className="auth-screen">
        <section className="auth-left">
          <header className="auth-topbar">
            <div className="auth-brand">
              <img src="/icon.png" alt="Mis Finanzas" />
              <span>Mis Finanzas</span>
            </div>
            <motion.button
              type="button"
              className="auth-theme-btn"
              onClick={toggleDarkMode}
              aria-label={resolvedTheme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              title={resolvedTheme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
              whileTap={prefersReducedMotion ? undefined : TAP_PRIMARY}
            >
              {resolvedTheme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </motion.button>
          </header>

          <div className="auth-content">
            {canSignIn ? (
              <motion.div
                className="auth-stack"
                {...reveal}
                transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.42, ease: EASE_OUT_EXPO }}
              >
                <div className="auth-badge">
                  <span className="auth-badge-dot" aria-hidden="true" />
                  <span>Control personal</span>
                </div>

                <h1 className="auth-title">
                  Tu plata,
                  <br />
                  <em>con orden.</em>
                </h1>

                <p className="auth-sub">
                  Registra, proyecta y decide mejor. Cada mes tiene su balance independiente y todo se sincroniza en tiempo real.
                </p>

                <motion.button
                  type="button"
                  className="auth-btn"
                  disabled={loading}
                  onClick={handleSignIn}
                  {...primaryInteractiveProps(prefersReducedMotion, loading)}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  <span>{loading ? 'Abriendo Google...' : 'Continuar con Google'}</span>
                </motion.button>

                {error && <div className="auth-err" role="alert">{error}</div>}

                <ul className="auth-features">
                  <li>
                    <span className="auth-feat-ic" aria-hidden="true"><CalendarCheck2 size={15} /></span>
                    <span>
                      <strong>Balance mensual independiente</strong> · Cada periodo arranca limpio.
                    </span>
                  </li>
                  <li>
                    <span className="auth-feat-ic" aria-hidden="true"><Layers size={15} /></span>
                    <span>
                      <strong>Compras en cuotas</strong> · Con o sin intereses, cuota fija automática.
                    </span>
                  </li>
                  <li>
                    <span className="auth-feat-ic" aria-hidden="true"><RefreshCw size={15} /></span>
                    <span>
                      <strong>Sincronización en tiempo real</strong> · Privado en todos tus dispositivos.
                    </span>
                  </li>
                </ul>
              </motion.div>
            ) : (
              <div className="env-card">
                <h2>Configuración de Firebase pendiente</h2>
                <p>
                  Esta vista previa no tiene configuradas las variables de entorno públicas de Firebase.
                  Agrégalas en <strong>Vercel → Settings → Environment Variables</strong> (Preview y Production) o en tu <code>.env.local</code>:
                </p>
                <ul className="env-list">
                  {missingFirebaseEnvVars.map((key) => (
                    <li key={key}>
                      <code>{key}</code>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <footer className="auth-footer">
            Tus datos son privados y solo tu cuenta puede acceder a ellos.
          </footer>
        </section>

        <aside className="auth-stage" aria-label="Vista previa interactiva de Mis Finanzas">
          <div className="auth-stage-grid" />
          <div className="auth-stage-glow" />

          <div className="auth-mockup">
            <motion.div
              className="am-chrome"
              {...reveal}
              transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.45, delay: 0.08, ease: EASE_OUT_EXPO }}
            >
              <div className="am-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <span className="am-chrome-label">Vista previa · {summary.fullLabel}</span>
              <span className={`am-chrome-pill ${summary.surplusPct < 0 ? 'neg' : ''}`}>
                {summary.surplusPct >= 0
                  ? `Superávit +${summary.surplusPct}%`
                  : `Déficit ${summary.surplusPct}%`}
              </span>
            </motion.div>

            <motion.div
              className="am-hero"
              {...reveal}
              transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.5, delay: 0.14, ease: EASE_OUT_EXPO }}
            >
              <div className="am-hero-head">
                <span className="am-eyebrow">Balance del mes</span>
                <div className="am-hero-pills">
                  <AnimatePresence initial={false}>
                    {!interacted && (
                      <motion.span
                        key="auth-sandbox-hint"
                        className="am-try-hint"
                        initial={{ opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.22, ease: EASE_OUT_EXPO }}
                      >
                        <span className="am-try-dot" aria-hidden="true" />
                        Toca para probar
                      </motion.span>
                    )}
                  </AnimatePresence>
                  <span className="am-live-pill">Independiente</span>
                </div>
              </div>

              <div className="am-amount num" aria-live="polite">
                S/ {balParts.whole}
                <span className="am-dec">.{balParts.dec}</span>
              </div>

              <div className="am-flow-row num">
                <span className="am-flow-item">
                  <span className="am-flow-dot in" aria-hidden="true" />
                  Ingresos <strong>S/ {fmt(animatedIncome)}</strong>
                </span>
                <span className="am-flow-item">
                  <span className="am-flow-dot out" aria-hidden="true" />
                  Egresos <strong>S/ {fmt(animatedExpense)}</strong>
                </span>
              </div>

              <div className="am-bars" role="group" aria-label="Selecciona un mes de ejemplo">
                {AUTH_PREVIEW_MONTHS.map((bar, idx) => {
                  const isActive = idx === activeMonthIdx;
                  const expHeight = isActive ? summary.expPctAdjusted : bar.expPct;
                  return (
                    <motion.button
                      key={bar.id}
                      type="button"
                      className={`am-bar-group ${isActive ? 'active' : 'dimmed'}`}
                      aria-pressed={isActive}
                      aria-label={`${bar.fullLabel}: balance de ejemplo`}
                      onPointerEnter={(e) => {
                        if (e.pointerType === 'mouse') {
                          setActiveMonthIdx(idx);
                          markInteracted();
                        }
                      }}
                      onClick={() => {
                        setActiveMonthIdx(idx);
                        markInteracted();
                      }}
                      whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="auth-bar-active"
                          className="am-bar-active-bg"
                          transition={prefersReducedMotion ? { duration: 0 } : PILL_LAYOUT}
                        />
                      )}
                      <div className="am-bar-pair">
                        <motion.span
                          className="am-bar inc"
                          style={{ transformOrigin: 'bottom' }}
                          initial={prefersReducedMotion ? false : { scaleY: 0, height: `${bar.incPct}%` }}
                          animate={{
                            scaleY: 1,
                            height: `${bar.incPct}%`,
                            scaleX: isActive ? 1.08 : 1,
                          }}
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : {
                                  scaleY: { duration: 0.45, delay: 0.24 + idx * 0.04, ease: EASE_OUT_EXPO },
                                  scaleX: CHART_SPRING,
                                  height: CHART_SPRING,
                                }
                          }
                        />
                        <motion.span
                          className="am-bar exp"
                          style={{ transformOrigin: 'bottom' }}
                          initial={prefersReducedMotion ? false : { scaleY: 0, height: `${expHeight}%` }}
                          animate={{
                            scaleY: 1,
                            height: `${expHeight}%`,
                            scaleX: isActive ? 1.08 : 1,
                          }}
                          transition={
                            prefersReducedMotion
                              ? { duration: 0 }
                              : {
                                  scaleY: { duration: 0.45, delay: 0.28 + idx * 0.04, ease: EASE_OUT_EXPO },
                                  scaleX: CHART_SPRING,
                                  height: CHART_SPRING,
                                }
                          }
                        />
                      </div>
                      <span className="am-bar-lbl">{bar.label}</span>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>

            <motion.div
              className="am-grid"
              {...reveal}
              transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.5, delay: 0.22, ease: EASE_OUT_EXPO }}
            >
              <div className="am-card am-card-due">
                <div className="am-card-lbl">Próximo vencimiento</div>
                <motion.button
                  type="button"
                  className={`am-due-toggle ${internetPaid ? 'paid' : ''}`}
                  aria-pressed={internetPaid}
                  onClick={() => {
                    setInternetPaid((prev) => !prev);
                    markInteracted();
                  }}
                  whileTap={prefersReducedMotion ? undefined : TAP_PRIMARY}
                >
                  <div className="am-due-row">
                    <div>
                      <div className="am-card-title">Internet fibra</div>
                      <span className={`am-pill ${internetPaid ? 'emerald' : 'amber'}`}>
                        {internetPaid ? (
                          <>
                            <Check size={10} strokeWidth={2.6} style={{ marginRight: 3 }} />
                            Pagado
                          </>
                        ) : (
                          'En 2 días'
                        )}
                      </span>
                    </div>
                    <div className="am-card-amt num">S/ {fmt(AUTH_DUE_INTERNET_AMOUNT)}</div>
                  </div>
                </motion.button>
                <div className="am-due-divider" />
                <div className="am-due-row muted">
                  <div>
                    <div className="am-due-sub">Alquiler</div>
                    <span className="am-due-day">Día 28</span>
                  </div>
                  <div className="am-due-amt num">S/ 650.00</div>
                </div>
              </div>

              <div className="am-card am-card-inst">
                <div className="am-card-lbl">Compra en cuotas</div>
                <div className="am-card-title">Audífonos Studio</div>
                <div className="am-inst-meta">
                  <span className="am-pill emerald num">
                    {instPreview.withInterest
                      ? `Cuota ${instPreview.currentInstallment}/${instPreview.months} · TEA ${instPreview.teaPct}%`
                      : `Cuota ${instPreview.currentInstallment}/${instPreview.months} · sin int.`}
                  </span>
                </div>

                <div className="am-inst-controls">
                  <div className="am-mini-seg" role="group" aria-label="Plazo en cuotas">
                    {INSTALLMENT_TERMS.map((term) => {
                      const active = instTerm === term;
                      return (
                        <button
                          key={term}
                          type="button"
                          className={`am-mini-btn num ${active ? 'active' : ''}`}
                          aria-pressed={active}
                          onClick={() => {
                            setInstTerm(term);
                            markInteracted();
                          }}
                        >
                          {active && (
                            <motion.span
                              layoutId="auth-inst-term"
                              className="am-mini-pill"
                              transition={prefersReducedMotion ? { duration: 0 } : PILL_LAYOUT}
                            />
                          )}
                          <span>{term}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="am-mini-seg" role="group" aria-label="Modalidad de interés">
                    {[
                      { value: false, label: 'Sin int.' },
                      { value: true, label: 'Con int.' },
                    ].map((opt) => {
                      const active = instWithInterest === opt.value;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          className={`am-mini-btn ${active ? 'active' : ''}`}
                          aria-pressed={active}
                          onClick={() => {
                            setInstWithInterest(opt.value);
                            markInteracted();
                          }}
                        >
                          {active && (
                            <motion.span
                              layoutId="auth-inst-mode"
                              className="am-mini-pill"
                              transition={prefersReducedMotion ? { duration: 0 } : PILL_LAYOUT}
                            />
                          )}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="am-inst-amt num" aria-live="polite">
                  S/ {fmt(animatedMonthlyFee)} <span>/ mes</span>
                </div>
                <div
                  className="am-inst-track"
                  style={{ gridTemplateColumns: `repeat(${instPreview.months}, 1fr)` }}
                >
                  {Array.from({ length: instPreview.months }).map((_, i) => (
                    <motion.span
                      key={`${instPreview.months}-${i}`}
                      className={`am-inst-seg ${i < instPreview.currentInstallment ? 'filled' : ''}`}
                      initial={prefersReducedMotion ? false : { scaleX: 0.4, opacity: 0.5 }}
                      animate={{ scaleX: 1, opacity: 1 }}
                      transition={prefersReducedMotion ? { duration: 0 } : { ...CHART_SPRING, delay: i * 0.015 }}
                    />
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </aside>
      </main>
    </WaveReveal>
  );
}
