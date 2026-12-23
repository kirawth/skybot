const UNITS = { m: 60_000, h: 3_600_000, d: 86_400_000, w: 604_800_000 };
const PART = /(\d{1,6})\s*([mhdw])/g;
const DURATION = /^(\d{1,6}\s*[mhdw]\s*)+$/;

/** Parses text such as `10m`, `2h 30m` or `1w` into milliseconds. */
export function parseDuration(text: string): number | undefined {
  const input = text.trim().toLowerCase();
  if (!DURATION.test(input)) return undefined;

  let total = 0;
  for (const [, amount, unit] of input.matchAll(PART))
    total += Number(amount) * UNITS[unit as keyof typeof UNITS];
  return total || undefined;
}
