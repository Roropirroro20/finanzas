import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  BookOpen,
  CalendarRange,
  ChevronDown,
  Command,
  Compass,
  CreditCard,
  FileText,
  Layers,
  Target,
} from 'lucide-react';
import { EASE_OUT_EXPO } from '../../lib/motion';
import { HelpVideoCard } from './HelpVideoCard';

interface GuideTopic {
  id: string;
  title: string;
  badge: string;
  icon: typeof BookOpen;
  summary: string;
  bullets: string[];
  showStatusPills?: boolean;
}

const GUIDE_TOPICS: GuideTopic[] = [
  {
    id: 'balance',
    title: 'Balance mensual independiente',
    badge: 'Mes a mes',
    icon: CalendarRange,
    summary: 'Cada periodo arranca limpio para mostrarte exactamente cómo cerraste ese mes.',
    bullets: [
      'El número principal refleja Ingresos − Egresos exclusivos del mes visible.',
      'El acumulado histórico (con tu saldo inicial) aparece aparte como referencia discreta.',
      'Usa las flechas o el selector superior para viajar entre meses anteriores y futuros.',
    ],
  },
  {
    id: 'movements',
    title: 'Registrar movimientos y cuotas',
    badge: 'Cuotas',
    icon: Layers,
    summary: 'Anota gastos e ingresos en soles o dólares en segundos, incluso fraccionados.',
    bullets: [
      'Al registrar un egreso puedes activar «¿Fue compra en cuotas?» en 3, 6, 12, 24 meses u otro plazo.',
      'Elige sin intereses o con intereses (TEA % o total final) para calcular la cuota fija automática.',
      'En Movimientos cuentas con buscador, filtro por método de pago y subtotal en vivo.',
    ],
  },
  {
    id: 'fixed',
    title: 'Fijos, vencimientos y tarjetas',
    badge: 'Vencimientos',
    icon: CreditCard,
    summary: 'Controla tus pagos recurrentes, cuotas vigentes y abonos de tarjeta sin duplicar gastos.',
    bullets: [
      'Los gastos fijos y compras en cuotas se proyectan automáticamente cada mes según su vigencia.',
      'Usa «Registrar pago de tarjeta» para bajar tu deuda de T. Crédito sin sumar un segundo egreso.',
      'Cada fijo muestra su estado actual dentro del periodo seleccionado:',
    ],
    showStatusPills: true,
  },
  {
    id: 'goals',
    title: 'Metas y ritmo diario',
    badge: 'Ritmo',
    icon: Target,
    summary: 'Compara cuánto llevas gastado frente a lo que debería ir según el día del mes.',
    bullets: [
      'Crea límites por categoría y revisa el indicador de ritmo para anticipar desvíos.',
      'Si ya armaste tus topes antes, usa «Copiar metas del mes pasado» para ahorrar tiempo.',
      'Complementa con metas de ahorro específicas con barra de progreso y aportes rápidos.',
    ],
  },
  {
    id: 'analysis',
    title: 'Análisis y exportación PDF/CSV',
    badge: 'PDF A4',
    icon: FileText,
    summary: 'Obtén una lectura clara de tus hábitos y guarda respaldos limpios cuando los necesites.',
    bullets: [
      'Revisa proyecciones, evolución acumulada, score de salud financiera y consejos accionables.',
      'Genera un reporte editorial mensual en formato A4 listo para imprimir o guardar como PDF.',
      'Descarga tus movimientos en CSV para abrirlos en Excel o Google Sheets.',
    ],
  },
  {
    id: 'shortcuts',
    title: 'Atajos y privacidad',
    badge: 'Ctrl + K',
    icon: Command,
    summary: 'Muévete más rápido con el teclado y protege tus montos cuando revisas en público.',
    bullets: [
      'Pulsa Ctrl + K (o ⌘K) para navegar entre vistas, crear movimientos o repetir este tour.',
      'El ícono del ojo activa el modo privacidad y enmascara montos (S/ ••••) en toda la app y PDF.',
      'Alterna entre Claro, Oscuro o Sistema desde la barra superior o aquí en Ajustes.',
    ],
  },
];

interface UserGuideSectionProps {
  onStartTour: () => void;
}

export function UserGuideSection({ onStartTour }: UserGuideSectionProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const toggle = (id: string) => {
    setOpenId((curr) => (curr === id ? null : id));
  };

  return (
    <section id="guia-de-uso" className="card sec-block guide-section" aria-label="Guía de uso">
      <div className="guide-top" data-tour="user-guide">
        <div>
          <div className="guide-eyebrow">
            <BookOpen size={13} strokeWidth={2} />
            <span>Guía de uso</span>
          </div>
          <div className="card-title" style={{ marginBottom: 4 }}>
            Conoce cómo funciona tu app
          </div>
          <div className="setting-desc">
            Repasa cada herramienta o vuelve a abrir el recorrido interactivo cuando lo necesites.
          </div>
        </div>
        <button type="button" className="btn green inline guide-tour-btn" onClick={onStartTour}>
          <Compass size={15} strokeWidth={2} />
          <span>Repetir tour guiado</span>
        </button>
      </div>

      <HelpVideoCard />

      <div className="guide-acc" role="list">
        {GUIDE_TOPICS.map((topic) => {
          const Icon = topic.icon;
          const isOpen = openId === topic.id;
          const panelId = `guide-panel-${topic.id}`;
          return (
            <div key={topic.id} className={`guide-acc-item ${isOpen ? 'open' : ''}`} role="listitem">
              <button
                type="button"
                className="guide-acc-trigger"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(topic.id)}
              >
                <span className="guide-acc-ic" aria-hidden="true">
                  <Icon size={16} strokeWidth={1.9} />
                </span>
                <span className="guide-acc-title">{topic.title}</span>
                <span className="guide-acc-badge num">{topic.badge}</span>
                <ChevronDown
                  size={16}
                  strokeWidth={2}
                  className={`guide-acc-chevron ${isOpen ? 'rotated' : ''}`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={panelId}
                    className="guide-acc-panel"
                    initial={prefersReducedMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
                    animate={
                      prefersReducedMotion
                        ? { opacity: 1 }
                        : { height: 'auto', opacity: 1 }
                    }
                    exit={prefersReducedMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { duration: 0.24, ease: EASE_OUT_EXPO }
                    }
                  >
                    <div className="guide-acc-body">
                      <p className="guide-acc-summary">{topic.summary}</p>
                      <ul className="guide-acc-list">
                        {topic.bullets.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                      {topic.showStatusPills && (
                        <div className="guide-status-pills">
                          <span className="guide-pill paid">Pagado</span>
                          <span className="guide-pill pending">Pendiente</span>
                          <span className="guide-pill overdue">Vencido</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
