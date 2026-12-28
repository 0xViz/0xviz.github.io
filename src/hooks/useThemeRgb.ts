import { useCallback, useSyncExternalStore } from 'react'
import { onThemeChange } from '@/themeStorage'

const rgbByCss = new Map<string, string>()

/** A canvas pixel is the only place where the browser turns any CSS color into RGB. */
function toRgb(css: string): string {
  const known = rgbByCss.get(css)
  if (known) return known
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const context = canvas.getContext('2d')!
  context.fillStyle = css
  context.fillRect(0, 0, 1, 1)
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data
  const rgb = `rgb(${red}, ${green}, ${blue})`
  rgbByCss.set(css, rgb)
  return rgb
}

/** A theme token such as `--up` as `rgb()`, for libraries that cannot read `oklch()`. */
export function useThemeRgb(token: string): string {
  const read = useCallback(
    () => toRgb(getComputedStyle(document.documentElement).getPropertyValue(token).trim()),
    [token],
  )
  return useSyncExternalStore(onThemeChange, read)
}

const isDark = () => document.documentElement.classList.contains('dark')

/** Light or dark side of the palette on the page, custom themes included. */
export function useThemeAppearance(): 'light' | 'dark' {
  return useSyncExternalStore(onThemeChange, isDark) ? 'dark' : 'light'
}
