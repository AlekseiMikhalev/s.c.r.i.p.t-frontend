const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** "2h ago" / "2 ч назад": the largest whole unit, in the UI locale. */
export function formatAgo(iso: string, locale: string, now = Date.now()): string {
  const elapsed = Math.max(0, now - new Date(iso).getTime());
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'always', style: 'narrow' });
  if (elapsed < HOUR) return format.format(-Math.max(1, Math.round(elapsed / MINUTE)), 'minute');
  if (elapsed < DAY) return format.format(-Math.round(elapsed / HOUR), 'hour');
  return format.format(-Math.round(elapsed / DAY), 'day');
}

const startOfDay = (time: number) => {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
};

/** "Today, 18:24" / "Yesterday, 09:10" / "12 Dec, 09:10". */
export function formatWhen(iso: string, locale: string, now = Date.now()): string {
  const time = new Date(iso).getTime();
  const clock = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' }).format(
    time,
  );
  const days = Math.round((startOfDay(now) - startOfDay(time)) / DAY);
  if (days <= 1) {
    const day = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(-days, 'day');
    return `${day.charAt(0).toLocaleUpperCase(locale)}${day.slice(1)}, ${clock}`;
  }
  const date = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(time);
  return `${date}, ${clock}`;
}

/** Short weekday of an ISO calendar date: "Mon" / "пн". */
export function weekday(isoDate: string, locale: string): string {
  const [year = 0, month = 1, day = 1] = isoDate.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' }).format(
    new Date(Date.UTC(year, month - 1, day)),
  );
}
