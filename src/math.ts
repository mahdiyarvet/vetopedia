export function parsePositive(raw: string): number | null {
  const text = raw.trim()
    .replace(/[۰-۹٠-٩]/g, digit => String(digit.charCodeAt(0) & 0xf))
    .replaceAll('٫', '.')
  if (!/^(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)$/.test(text)) return null
  const value = Number(text)
  return Number.isFinite(value) && value > 0 ? value : null
}

function finite(value: number): number {
  if (!Number.isFinite(value)) throw new RangeError('Expected a finite number')
  return value
}

function positive(value: number): number {
  if (finite(value) <= 0) throw new RangeError('Expected a positive number')
  return value
}

export function dose(weightKg: number, mgPerKg: number, mgPerMl: number) {
  const mg = positive(positive(weightKg) * positive(mgPerKg))
  const ml = positive(mg / positive(mgPerMl))
  return { mg, ml }
}

export function infusion(volumeMl: number, durationHours: number, dropsPerMl: number) {
  const mlPerHour = positive(positive(volumeMl) / positive(durationHours))
  const dropsPerMinute = positive(mlPerHour / 60 * positive(dropsPerMl))
  return { mlPerHour, dropsPerMinute }
}

export function weightChange(initialGrams: number, finalGrams: number) {
  const grams = positive(finalGrams) - positive(initialGrams)
  const percent = finite(grams / initialGrams * 100)
  return { grams, percent }
}

// Each factor is the number of micrograms or microlitres in one unit.
const scales = new Map<string, [kind: 'mass' | 'volume', factor: number]>([
  ['kg', ['mass', 1_000_000_000]],
  ['g', ['mass', 1_000_000]],
  ['mg', ['mass', 1_000]],
  ['mcg', ['mass', 1]],
  ['lb', ['mass', 453_592_370]],
  ['oz', ['mass', 28_349_523.125]],
  ['L', ['volume', 1_000_000]],
  ['mL', ['volume', 1_000]],
  ['µL', ['volume', 1]],
])

export function convert(value: number, from: string, to: string): number {
  finite(value)
  if ((from === 'C' || from === 'F') && (to === 'C' || to === 'F')) {
    if (from === to) return value
    return finite(from === 'C' ? value * 1.8 + 32 : (value - 32) / 1.8)
  }
  const source = scales.get(from)
  const target = scales.get(to)
  if (!source || !target || source[0] !== target[0]) {
    throw new RangeError('Incompatible or unknown units')
  }
  if (value === 0) return 0
  return positive(positive(value) * (source[1] / target[1]))
}
