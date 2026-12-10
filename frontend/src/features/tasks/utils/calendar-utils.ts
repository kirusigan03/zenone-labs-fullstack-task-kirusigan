export interface CalendarCell {
  isoDate: string;
  dayOfMonth: number;
  inCurrentMonth: boolean;
}

const FULL_MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const WEEKDAY_LABELS = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
] as const;

export function toIsoDate(year: number, monthIndex: number, day: number): string {
  const yyyy = String(year).padStart(4, "0");
  const mm = String(monthIndex + 1).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function getTodayLocalIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return `${FULL_MONTH_NAMES[monthIndex]} ${year}`;
}

export function addMonths(
  year: number,
  monthIndex: number,
  delta: number
): { year: number; monthIndex: number } {
  const utc = new Date(Date.UTC(year, monthIndex + delta, 1));
  return {
    year: utc.getUTCFullYear(),
    monthIndex: utc.getUTCMonth(),
  };
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

export function buildMonthGrid(year: number, monthIndex: number): CalendarCell[] {
  const firstWeekday = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const daysInMonth = getDaysInMonth(year, monthIndex);
  const prevMonth = addMonths(year, monthIndex, -1);
  const prevMonthDays = getDaysInMonth(prevMonth.year, prevMonth.monthIndex);

  const cells: CalendarCell[] = [];

  for (let i = firstWeekday - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    cells.push({
      isoDate: toIsoDate(prevMonth.year, prevMonth.monthIndex, day),
      dayOfMonth: day,
      inCurrentMonth: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      isoDate: toIsoDate(year, monthIndex, day),
      dayOfMonth: day,
      inCurrentMonth: true,
    });
  }

  const nextMonth = addMonths(year, monthIndex, 1);
  const remainder = cells.length % 7;
  const trailingCount = remainder === 0 ? 0 : 7 - remainder;
  for (let day = 1; day <= trailingCount; day++) {
    cells.push({
      isoDate: toIsoDate(nextMonth.year, nextMonth.monthIndex, day),
      dayOfMonth: day,
      inCurrentMonth: false,
    });
  }

  return cells;
}
