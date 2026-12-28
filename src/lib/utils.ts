export type ClassValue = string | number | null | undefined | false;

/** Minimal class-name joiner. Keeps the bundle free of extra dependencies. */
export function cn(...values: ClassValue[]): string {
  return values.filter(Boolean).join(' ');
}

export function formatNumber(value: number, fractionDigits = 0): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  return `${value.slice(0, Math.max(0, max - 1))}…`;
}
