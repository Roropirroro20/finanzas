import { useCallback, useState } from 'react';

export function useMonthNav() {
  const [nav, setNav] = useState<{ month: Date; direction: 1 | -1 }>(() => {
    const now = new Date();
    return { month: new Date(now.getFullYear(), now.getMonth(), 1), direction: 1 };
  });

  const prevMonth = useCallback(() => {
    setNav((curr) => ({
      month: new Date(curr.month.getFullYear(), curr.month.getMonth() - 1, 1),
      direction: -1,
    }));
  }, []);

  const nextMonth = useCallback(() => {
    setNav((curr) => ({
      month: new Date(curr.month.getFullYear(), curr.month.getMonth() + 1, 1),
      direction: 1,
    }));
  }, []);

  const setMonth = useCallback((year: number, monthIdx: number) => {
    setNav((curr) => {
      const target = new Date(year, monthIdx, 1);
      const direction: 1 | -1 = target.getTime() >= curr.month.getTime() ? 1 : -1;
      return { month: target, direction };
    });
  }, []);

  const goToday = useCallback(() => {
    const now = new Date();
    setNav((curr) => {
      const target = new Date(now.getFullYear(), now.getMonth(), 1);
      const direction: 1 | -1 = target.getTime() >= curr.month.getTime() ? 1 : -1;
      return { month: target, direction };
    });
  }, []);

  return {
    month: nav.month,
    direction: nav.direction,
    prevMonth,
    nextMonth,
    setMonth,
    goToday,
  };
}
