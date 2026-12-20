/** Facts checked more than this many days ago are flagged "may be out of date". */
export const STALE_AFTER_DAYS = 365;

const DAY_MS = 24 * 60 * 60 * 1000;

export function daysSince(checked: string, now: Date = new Date()): number {
  const t = Date.parse(`${checked}T00:00:00Z`);
  if (Number.isNaN(t)) return Number.POSITIVE_INFINITY;
  return Math.floor((now.getTime() - t) / DAY_MS);
}

export function isStale(checked: string | undefined, now: Date = new Date()): boolean {
  if (!checked) return false;
  return daysSince(checked, now) > STALE_AFTER_DAYS;
}

export function formatChecked(checked: string): string {
  const d = new Date(`${checked}T00:00:00Z`);
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
