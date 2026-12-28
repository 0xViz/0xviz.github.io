/** Hue 0–360, saturation and value 0–1. */
export type Hsv = { h: number; s: number; v: number }

/** `hex` is a normalized `#RRGGBB`. A gray has no hue of its own and reports 0. */
export function hexToHsv(hex: string): Hsv {
  const value = Number.parseInt(hex.slice(1), 16)
  const [r, g, b] = [value >> 16, (value >> 8) & 255, value & 255].map((channel) => channel / 255)
  const max = Math.max(r, g, b)
  const range = max - Math.min(r, g, b)
  const sector =
    range === 0
      ? 0
      : max === r
        ? ((g - b) / range + 6) % 6
        : max === g
          ? (b - r) / range + 2
          : (r - g) / range + 4
  return { h: sector * 60, s: max === 0 ? 0 : range / max, v: max }
}

export function hsvToHex({ h, s, v }: Hsv): string {
  const channel = (offset: number) => {
    const k = (offset + h / 60) % 6
    const value = v - v * s * Math.max(0, Math.min(k, 4 - k, 1))
    return Math.round(value * 255).toString(16).padStart(2, '0')
  }
  return `#${channel(5)}${channel(3)}${channel(1)}`.toUpperCase()
}
