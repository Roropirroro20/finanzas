import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, Download, FileText, LogOut, Trash2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import { exportTransactionsCSV, numVal, round2 } from '../lib/format';
import { ACCORDION_SPRING, ACCORDION_VARIANTS } from '../lib/motion';
import { useAppPreferences } from '../contexts/AppPreferencesContext';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { UserGuideSection } from '../components/guide/UserGuideSection';
import type { FinanceSettings, FinanceState, ThemePreference } from '../types/finance';

interface AjustesViewProps {
  user: User;
  state: FinanceState;
  onUpdateSettings: (patch: Partial<FinanceSettings>, message?: string) => Promise<boolean>;
  onExportPdf: () => void;
  onStartTour: () => void;
  onResetAll: () => Promise<boolean>;
  onSignOut: () => Promise<void>;
  onNotify: (msg: string, tone?: 'default' | 'ok' | 'warn' | 'bad') => void;
}

export function AjustesView({
  user,
  state,
  onUpdateSettings,
  onExportPdf,
  onStartTour,
  onResetAll,
  onSignOut,
  onNotify,
}: AjustesViewProps) {
  const { theme, setTheme, privacyMode, togglePrivacyMode } = useAppPreferences();
  const prefersReducedMotion = useReducedMotion();
  const [imgFailed, setImgFailed] = useState(false);
  const [paramsOpen, setParamsOpen] = useState(true);
  const [dataOpen, setDataOpen] = useState(true);
  const [sueldo, setSueldo] = useState(String(state.settings.sueldo || 1025));
  const [opening, setOpening] = useState(String(numVal(state.settings.openingBalance)));
  const [fx, setFx] = useState(String(state.settings.fxRate || 3.75));
  const [savingsPct, setSavingsPct] = useState(String(state.settings.budget?.savings ?? 20));

  useEffect(() => {
    setSueldo(String(state.settings.sueldo || 1025));
    setOpening(String(numVal(state.settings.openingBalance)));
    setFx(String(state.settings.fxRate || 3.75));
    setSavingsPct(String(state.settings.budget?.savings ?? 20));
  }, [state.settings]);

  const name = user.displayName || 'Usuario';
  const email = user.email || '';
  const initial = name.charAt(0).toUpperCase();

  const saveSueldo = () => {
    const v = parseFloat(sueldo);
    if (v > 0) void onUpdateSettings({ sueldo: round2(v) }, 'Sueldo actualizado');
  };

  const saveOpening = () => {
    const trimmed = opening.trim();
    const v = trimmed === '' ? 0 : parseFloat(trimmed);
    if (!Number.isFinite(v)) {
      onNotify('Ingresa un saldo válido', 'warn');
      return;
    }
    void onUpdateSettings({ openingBalance: round2(v) }, 'Saldo inicial actualizado');
  };

  const saveFx = () => {
    const v = parseFloat(fx);
    if (v > 0) void onUpdateSettings({ fxRate: round2(v) }, 'Tipo de cambio actualizado');
  };

  const saveSavings = () => {
    const s = parseInt(savingsPct, 10) || 0;
    if (s < 1 || s > 90) {
      onNotify('Ingresa un % entre 1 y 90', 'warn');
      return;
    }
    const wants = Math.round((100 - s) * 0.375);
    const needs = 100 - s - wants;
    void onUpdateSettings({ budget: { needs, wants, savings: s } }, 'Meta de ahorro guardada');
  };

  const handleExport = () => {
    const ok = exportTransactionsCSV(state.transactions);
    onNotify(ok ? 'CSV descargado' : 'No hay movimientos para exportar', ok ? 'ok' : 'warn');
  };

  const handleReset = () => {
    if (!window.confirm('¿Borrar TODOS los datos? Esta acción es irreversible.')) return;
    if (!window.confirm('Última confirmación: se eliminarán todos tus movimientos, fijos, deudas y metas.')) return;
    void onResetAll();
  };

  return (
    <div>
      <div className="view-head">
        <div>
          <div className="view-eyebrow">Configuración</div>
          <h1 className="view-title">Ajustes</h1>
        </div>
      </div>

      <section className="card sec-block">
        <div className="setting-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <div className="avatar lg">
              {user.photoURL && !imgFailed ? (
                <img
                  src={user.photoURL}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                />
              ) : (
                initial
              )}
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="setting-lbl">{name}</div>
              <div className="setting-desc" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {email}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn secondary inline"
            onClick={() => {
              if (window.confirm('¿Cerrar sesión?')) void onSignOut();
            }}
          >
            <LogOut size={14} /> Salir
          </button>
        </div>
      </section>

      <section className="card sec-block">
        <div className="card-title" style={{ marginBottom: 12 }}>Apariencia y privacidad</div>

        <div className="setting-row">
          <div>
            <div className="setting-lbl">Tema de la interfaz</div>
            <div className="setting-desc">Elige entre claro editorial, oscuro editorial o automático del sistema.</div>
          </div>
          <div className="setting-input-wrap">
            <SegmentedControl<ThemePreference>
              layoutId="settings-theme-seg"
              value={theme}
              onChange={(val) => {
                setTheme(val);
                onNotify(`Tema: ${val === 'light' ? 'Claro' : val === 'dark' ? 'Oscuro' : 'Sistema'}`, 'default');
              }}
              options={[
                { value: 'light', label: 'Claro' },
                { value: 'dark', label: 'Oscuro' },
                { value: 'system', label: 'Sistema' },
              ]}
            />
          </div>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-lbl">Modo privacidad</div>
            <div className="setting-desc">Oculta todos los montos (S/ ••••) en tarjetas, listas, gráficos y reportes.</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={privacyMode}
            aria-label="Activar modo privacidad"
            className={`switch-pill ${privacyMode ? 'on' : ''}`}
            onClick={togglePrivacyMode}
          >
            <span className="switch-thumb" />
          </button>
        </div>
      </section>

      <section className="card sec-block">
        <button
          type="button"
          className="sec-acc-head"
          aria-expanded={paramsOpen}
          aria-controls="settings-params-panel"
          onClick={() => setParamsOpen((prev) => !prev)}
        >
          <span className="card-title">Parámetros financieros</span>
          <motion.span
            className="sec-acc-chevron"
            animate={{ rotate: paramsOpen ? 180 : 0 }}
            transition={prefersReducedMotion ? { duration: 0 } : ACCORDION_SPRING}
            aria-hidden="true"
          >
            <ChevronDown size={16} />
          </motion.span>
        </button>

        <AnimatePresence initial={false}>
          {paramsOpen && (
            <motion.div
              id="settings-params-panel"
              className="sec-acc-panel"
              initial="collapsed"
              animate="expanded"
              exit="collapsed"
              variants={ACCORDION_VARIANTS}
              transition={prefersReducedMotion ? { duration: 0 } : ACCORDION_SPRING}
            >
              <div className="setting-row">
                <div>
                  <div className="setting-lbl">Sueldo mensual referencial</div>
                  <div className="setting-desc">Base para proyecciones y meta general de ahorro.</div>
                </div>
                <div className="setting-input-wrap">
                  <span className="num" style={{ color: 'var(--muted)' }}>S/</span>
                  <input
                    type={privacyMode ? 'password' : 'number'}
                    className="setting-input"
                    min="0"
                    step="50"
                    inputMode="decimal"
                    value={sueldo}
                    onChange={(e) => setSueldo(e.target.value)}
                    onBlur={saveSueldo}
                    onKeyDown={(e) => { if (e.key === 'Enter') saveSueldo(); }}
                  />
                </div>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-lbl">Saldo inicial histórico</div>
                  <div className="setting-desc">
                    Dinero previo al uso de la app. Se refleja en tu acumulado histórico sin alterar el balance mensual.
                  </div>
                </div>
                <div className="setting-input-wrap">
                  <span className="num" style={{ color: 'var(--muted)' }}>S/</span>
                  <input
                    type={privacyMode ? 'password' : 'number'}
                    className="setting-input"
                    step="0.01"
                    inputMode="decimal"
                    placeholder="0"
                    value={opening}
                    onChange={(e) => setOpening(e.target.value)}
                    onBlur={saveOpening}
                    onKeyDown={(e) => { if (e.key === 'Enter') saveOpening(); }}
                  />
                </div>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-lbl">Tipo de cambio (USD → PEN)</div>
                  <div className="setting-desc">1 dólar equivale a este monto en soles al registrar o pagar en USD.</div>
                </div>
                <div className="setting-input-wrap">
                  <span className="num" style={{ color: 'var(--muted)' }}>S/</span>
                  <input
                    type="number"
                    className="setting-input"
                    min="1"
                    step="0.01"
                    inputMode="decimal"
                    value={fx}
                    onChange={(e) => setFx(e.target.value)}
                    onBlur={saveFx}
                    onKeyDown={(e) => { if (e.key === 'Enter') saveFx(); }}
                  />
                </div>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-lbl">% de ahorro objetivo</div>
                  <div className="setting-desc">Define tu meta mensual (regla sugerida 50/30/20).</div>
                </div>
                <div className="setting-input-wrap">
                  <input
                    type="number"
                    className="setting-input"
                    style={{ width: 82 }}
                    min="1"
                    max="90"
                    step="1"
                    inputMode="numeric"
                    value={savingsPct}
                    onChange={(e) => setSavingsPct(e.target.value)}
                    onBlur={saveSavings}
                    onKeyDown={(e) => { if (e.key === 'Enter') saveSavings(); }}
                  />
                  <span className="num" style={{ color: 'var(--muted)' }}>%</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <UserGuideSection onStartTour={onStartTour} />

      <section className="card sec-block">
        <button
          type="button"
          className="sec-acc-head"
          aria-expanded={dataOpen}
          aria-controls="settings-data-panel"
          onClick={() => setDataOpen((prev) => !prev)}
        >
          <span className="card-title">Datos</span>
          <motion.span
            className="sec-acc-chevron"
            animate={{ rotate: dataOpen ? 180 : 0 }}
            transition={prefersReducedMotion ? { duration: 0 } : ACCORDION_SPRING}
            aria-hidden="true"
          >
            <ChevronDown size={16} />
          </motion.span>
        </button>

        <AnimatePresence initial={false}>
          {dataOpen && (
            <motion.div
              id="settings-data-panel"
              className="sec-acc-panel"
              initial="collapsed"
              animate="expanded"
              exit="collapsed"
              variants={ACCORDION_VARIANTS}
              transition={prefersReducedMotion ? { duration: 0 } : ACCORDION_SPRING}
            >
              <div className="setting-row" style={{ cursor: 'pointer' }} onClick={onExportPdf}>
                <div>
                  <div className="setting-lbl">Exportar reporte mensual (PDF)</div>
                  <div className="setting-desc">Genera una vista A4 editorial del mes actual lista para guardar como PDF.</div>
                </div>
                <button type="button" className="btn secondary inline" onClick={(e) => { e.stopPropagation(); onExportPdf(); }}>
                  <FileText size={14} /> Imprimir / PDF
                </button>
              </div>

              <div className="setting-row" style={{ cursor: 'pointer' }} onClick={handleExport}>
                <div>
                  <div className="setting-lbl">Exportar a CSV</div>
                  <div className="setting-desc">Descarga tus movimientos con moneda original, tipo de cambio y pagos TC.</div>
                </div>
                <button type="button" className="btn secondary inline" onClick={(e) => { e.stopPropagation(); handleExport(); }}>
                  <Download size={14} /> Descargar
                </button>
              </div>

              <div className="setting-row">
                <div>
                  <div className="setting-lbl" style={{ color: 'var(--clay-ink)' }}>Borrar todos los datos</div>
                  <div className="setting-desc">Acción definitiva. Se eliminarán todos tus movimientos, metas y fijos.</div>
                </div>
                <button type="button" className="btn danger inline" onClick={handleReset}>
                  <Trash2 size={14} /> Borrar
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <div className="author-legend">
        Mis Finanzas · Diseñado por <strong>Rodrigo Mendoza</strong>
      </div>
    </div>
  );
}
