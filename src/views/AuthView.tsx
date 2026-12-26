import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { CalendarCheck2, Layers, Moon, RefreshCw, Sun } from 'lucide-react';
import {
  isFirebaseConfigured,
  missingFirebaseEnvVars,
  signInWithGoogle,
} from '../lib/firebase';
import { EASE_OUT_EXPO } from '../lib/motion';
import { useAppPreferences } from '../contexts/AppPreferencesContext';

const PREVIEW_BARS = [
  { label: 'Jul', inc: 68, exp: 42 },
  { label: 'Ago', inc: 74, exp: 51 },
  { label: 'Set', inc: 71, exp: 46 },
  { label: 'Oct', inc: 82, exp: 55 },
  { label: 'Nov', inc: 79, exp: 44 },
  { label: 'Dic', inc: 94, exp: 39 },
];

export function AuthView() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { resolvedTheme, toggleDarkMode } = useAppPreferences();
  const prefersReducedMotion = useReducedMotion();

  const isDevAuthPreview =
    import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('preview') === 'auth';

  const canSignIn = isFirebaseConfigured || isDevAuthPreview;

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
    <main className="auth-screen">
      <section className="auth-left">
        <header className="auth-topbar">
          <div className="auth-brand">
            <img src="/icon.png" alt="Mis Finanzas" />
            <span>Mis Finanzas</span>
          </div>
          <button
            type="button"
            className="auth-theme-btn"
            onClick={toggleDarkMode}
            aria-label={resolvedTheme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            title={resolvedTheme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
          >
            {resolvedTheme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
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

              <button type="button" className="auth-btn" disabled={loading} onClick={handleSignIn}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                <span>{loading ? 'Abriendo Google...' : 'Continuar con Google'}</span>
              </button>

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

      <aside className="auth-stage" aria-hidden="true">
        <div className="auth-stage-grid" />
        <div className="auth-stage-glow" />

        <div className="auth-mockup">
          <motion.div
            className="am-chrome"
            {...reveal}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.45, delay: 0.08, ease: EASE_OUT_EXPO }}
          >
            <div className="am-dots">
              <span />
              <span />
              <span />
            </div>
            <span className="am-chrome-label">Vista previa · Dic. 2026</span>
            <span className="am-chrome-pill">Superávit +42%</span>
          </motion.div>

          <motion.div
            className="am-hero"
            {...reveal}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.5, delay: 0.14, ease: EASE_OUT_EXPO }}
          >
            <div className="am-hero-head">
              <span className="am-eyebrow">Balance del mes</span>
              <span className="am-live-pill">Independiente</span>
            </div>

            <div className="am-amount num">
              S/ 2,485<span className="am-dec">.60</span>
            </div>

            <div className="am-flow-row num">
              <span className="am-flow-item">
                <span className="am-flow-dot in" />
                Ingresos <strong>S/ 4,150.00</strong>
              </span>
              <span className="am-flow-item">
                <span className="am-flow-dot out" />
                Egresos <strong>S/ 1,664.40</strong>
              </span>
            </div>

            <div className="am-bars">
              {PREVIEW_BARS.map((bar, idx) => (
                <div key={bar.label} className="am-bar-group">
                  <div className="am-bar-pair">
                    <motion.span
                      className="am-bar inc"
                      style={{ height: `${bar.inc}%`, transformOrigin: 'bottom' }}
                      initial={prefersReducedMotion ? false : { scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { duration: 0.45, delay: 0.24 + idx * 0.04, ease: EASE_OUT_EXPO }
                      }
                    />
                    <motion.span
                      className="am-bar exp"
                      style={{ height: `${bar.exp}%`, transformOrigin: 'bottom' }}
                      initial={prefersReducedMotion ? false : { scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { duration: 0.45, delay: 0.28 + idx * 0.04, ease: EASE_OUT_EXPO }
                      }
                    />
                  </div>
                  <span className="am-bar-lbl">{bar.label}</span>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            className="am-grid"
            {...reveal}
            transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.5, delay: 0.22, ease: EASE_OUT_EXPO }}
          >
            <div className="am-card am-card-due">
              <div className="am-card-lbl">Próximo vencimiento</div>
              <div className="am-due-row">
                <div>
                  <div className="am-card-title">Internet fibra</div>
                  <span className="am-pill amber">En 2 días</span>
                </div>
                <div className="am-card-amt num">S/ 110.00</div>
              </div>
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
                <span className="am-pill emerald">Cuota 2/6 · sin int.</span>
              </div>
              <div className="am-inst-amt num">
                S/ 299.50 <span>/ mes</span>
              </div>
              <div className="am-inst-track">
                {Array.from({ length: 6 }).map((_, i) => (
                  <span key={i} className={`am-inst-seg ${i < 2 ? 'filled' : ''}`} />
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      </aside>
    </main>
  );
}
