import type { FinanceState } from '../types/finance';
import { monthKey } from './dates';

export function getDevPreviewFixture(): {
  user: { uid: string; displayName: string; email: string; photoURL: null };
  state: FinanceState;
} {
  const now = new Date();
  const mk = monthKey(now);
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const pm = monthKey(prevDate);
  const prev2Date = new Date(now.getFullYear(), now.getMonth() - 2, 1);
  const pm2 = monthKey(prev2Date);
  const prev3Date = new Date(now.getFullYear(), now.getMonth() - 3, 1);
  const pm3 = monthKey(prev3Date);

  return {
    user: {
      uid: 'dev-preview-user',
      displayName: 'Rodrigo Mendoza',
      email: 'preview@misfinanzas.local',
      photoURL: null,
    },
    state: {
      transactions: [
        { id: 'p3-1', date: `${pm3}-01`, type: 'in', amount: 3400, category: 'sueldo', description: 'Sueldo mensual', method: 'debito', createdAt: 10 },
        { id: 'p3-2', date: `${pm3}-05`, type: 'out', amount: 950, category: 'comida', description: 'Supermercado y menús', method: 'debito', createdAt: 11 },
        { id: 'p3-3', date: `${pm3}-12`, type: 'out', amount: 650, category: 'telefono', description: 'Alquiler y servicios', method: 'transferencia', createdAt: 12 },
        { id: 'p2-1', date: `${pm2}-01`, type: 'in', amount: 3400, category: 'sueldo', description: 'Sueldo mensual', method: 'debito', createdAt: 20 },
        { id: 'p2-2', date: `${pm2}-09`, type: 'out', amount: 1120, category: 'comida', description: 'Compras del mes', method: 'credito', createdAt: 21 },
        { id: 'p2-3', date: `${pm2}-18`, type: 'out', amount: 720, category: 'salidas', description: 'Salidas y viajes cortos', method: 'yape', createdAt: 22 },
        { id: 'p1-1', date: `${pm}-01`, type: 'in', amount: 3600, category: 'sueldo', description: 'Sueldo mensual', method: 'debito', createdAt: 30 },
        { id: 'p1-2', date: `${pm}-04`, type: 'out', amount: 880, category: 'comida', description: 'Supermercado', method: 'credito', createdAt: 31 },
        { id: 'p1-3', date: `${pm}-11`, type: 'out', amount: 420, category: 'transporte', description: 'Movilidad', method: 'yape', createdAt: 32 },
        { id: 'p1-4', date: `${pm}-15`, type: 'out', amount: 650, category: 'otros', description: 'Alquiler', method: 'transferencia', fixedId: 'fx-alq', createdAt: 33 },
        { id: 'tx-1', date: `${mk}-01`, type: 'in', amount: 3600, category: 'sueldo', description: 'Sueldo mensual', method: 'debito', createdAt: 100 },
        { id: 'tx-2', date: `${mk}-03`, type: 'in', amount: 550, category: 'extra', description: 'Consultoría freelance', method: 'yape', createdAt: 101 },
        { id: 'tx-3', date: `${mk}-04`, type: 'out', amount: 320, category: 'comida', description: 'Supermercado Metro', method: 'credito', createdAt: 102 },
        { id: 'tx-4', date: `${mk}-07`, type: 'out', amount: 89.9, category: 'suscripciones', description: 'Plan celular', method: 'debito', fixedId: 'fx-cel', createdAt: 103 },
        { id: 'tx-5', date: `${mk}-09`, type: 'out', amount: 48.5, category: 'transporte', description: 'Uber aeropuerto', method: 'credito', createdAt: 104 },
        { id: 'tx-6', date: `${mk}-11`, type: 'out', amount: 230, category: 'salidas', description: 'Cena de equipo', method: 'yape', createdAt: 105 },
        { id: 'tx-7', date: `${mk}-14`, type: 'out', amount: 299.5, category: 'salud', description: 'Audífonos (Cuota 1/6 · sin int.)', method: 'credito', fixedId: 'fx-aud', createdAt: 106 },
        { id: 'tx-8', date: `${mk}-16`, type: 'out', amount: 185, category: 'comida', description: 'Almuerzos semana', method: 'efectivo', createdAt: 107 },
        { id: 'tx-9', date: `${mk}-18`, type: 'out', amount: 150, category: 'otros', description: 'Pago tarjeta BCP', method: 'debito', isCardPayment: true, createdAt: 108 },
      ],
      fixedExpenses: [
        {
          id: 'fx-alq',
          name: 'Alquiler',
          amount: 650,
          dueDay: 28,
          category: 'otros',
          method: 'transferencia',
          createdMonth: pm3,
          active: true,
        },
        {
          id: 'fx-cel',
          name: 'Plan celular',
          amount: 89.9,
          dueDay: 7,
          category: 'suscripciones',
          method: 'debito',
          createdMonth: pm3,
          active: true,
        },
        {
          id: 'fx-int',
          name: 'Internet fibra',
          amount: 110,
          dueDay: 26,
          category: 'telefono',
          method: 'debito',
          createdMonth: pm3,
          active: true,
        },
        {
          id: 'fx-aud',
          name: 'Audífonos',
          amount: 299.5,
          dueDay: 14,
          category: 'salud',
          method: 'credito',
          termMonths: 6,
          startMonth: mk,
          createdMonth: mk,
          active: true,
          installment: {
            principal: 1797,
            totalPayable: 1797,
            totalInterest: 0,
            tea: 0,
            withInterest: false,
          },
        },
        {
          id: 'fx-lap',
          name: 'Laptop trabajo',
          amount: 286.4,
          dueDay: 29,
          category: 'universidad',
          method: 'credito',
          termMonths: 12,
          startMonth: pm,
          createdMonth: pm,
          active: true,
          installment: {
            principal: 2900,
            totalPayable: 3436.8,
            totalInterest: 536.8,
            tea: 38.5,
            withInterest: true,
          },
        },
      ],
      debts: [
        {
          id: 'd-1',
          person: 'Óscar',
          amount: 240,
          direction: 'owed',
          note: 'Entradas concierto',
          createdMonth: mk,
          settled: false,
        },
        {
          id: 'd-2',
          person: 'Tarjeta Interbank',
          amount: 420,
          direction: 'owe',
          dueDate: `${mk}-27`,
          note: 'Saldo anterior',
          createdMonth: mk,
          settled: false,
        },
      ],
      monthlyGoals: [
        { id: 'mg-1', category: 'comida', limit: 900, month: mk },
        { id: 'mg-2', category: 'salidas', limit: 350, month: mk },
        { id: 'mg-3', category: 'comida', limit: 900, month: pm },
        { id: 'mg-4', category: 'transporte', limit: 250, month: pm },
      ],
      goals: {
        generalPct: 25,
        specific: [
          { id: 'sg-1', name: 'Fondo de emergencia', target: 10000, current: 6400, currency: 'PEN' },
          { id: 'sg-2', name: 'Viaje a Cusco', target: 2800, current: 1350, currency: 'PEN' },
        ],
      },
      settings: {
        sueldo: 3600,
        openingBalance: 4200,
        fxRate: 3.75,
        budget: { needs: 50, wants: 25, savings: 25 },
        tutorialSeen: true,
      },
    },
  };
}
