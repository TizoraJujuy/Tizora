const wholeDollars = new Intl.NumberFormat("es-AR");

export function formatUsdMinor(value: string | bigint) {
  const amount = BigInt(value);
  const cents = String(amount % BigInt(100)).padStart(2, "0");
  return `USD ${wholeDollars.format(amount / BigInt(100))},${cents}`;
}

export function parseUsdMinor(input: string) {
  const match = /^(\d{1,19})(?:[.,](\d{1,2}))?$/.exec(input.trim());
  if (!match) return null;
  const minor = BigInt(match[1] + (match[2] ?? "").padEnd(2, "0"));
  return minor > BigInt(0) ? String(minor) : null;
}
