import type { CandleInterval, MarketCandle } from './types.ts'

export const MINUTE_MS = 60_000
export const HOUR_MS = 60 * MINUTE_MS
export const DAY_MS = 24 * HOUR_MS

const WEEK_MS = 7 * DAY_MS
const AVERAGE_MONTH_MS = (365.25 * DAY_MS) / 12

const AUTO_WINDOW_MS: Record<CandleInterval, number> = {
  '1m': HOUR_MS,
  '5m': 4 * HOUR_MS,
  '15m': DAY_MS,
  '30m': DAY_MS,
  '1h': DAY_MS,
  '2h': 3 * DAY_MS,
  '4h': 3 * DAY_MS,
  '1d': AVERAGE_MONTH_MS,
  '1w': 90 * DAY_MS,
}

export type RollingVwapStdevMultipliers = {
  multiplier1: number
  multiplier2: number
  multiplier3: number
}

export type RollingVwapBandType = 'stdev' | 'percentage'

export type RollingVwapBandPercentages = {
  band1: number
  band2: number
  band3: number
}

export type RollingVwapFixedTimePeriod = {
  useFixedTimePeriod: boolean
  days: number
  hours: number
  minutes: number
}

/** Every value is `null` while the window has no usable average. */
export type RollingVwapPoint = {
  time: number
  vwap: number | null
  stdev: number | null
  upper1: number | null
  lower1: number | null
  upper2: number | null
  lower2: number | null
  upper3: number | null
  lower3: number | null
}

export type RollingVwapComputeOptions = {
  minBars?: number
  multipliers?: RollingVwapStdevMultipliers
  bandType?: RollingVwapBandType
  percentages?: RollingVwapBandPercentages
}

export const DEFAULT_ROLLING_VWAP_MIN_BARS = 10

export const DEFAULT_ROLLING_VWAP_STDEV_MULTIPLIERS: RollingVwapStdevMultipliers = {
  multiplier1: 0,
  multiplier2: 0,
  multiplier3: 0,
}

export const ROLLING_VWAP_BAND_TYPES: readonly RollingVwapBandType[] = ['stdev', 'percentage']
export const DEFAULT_ROLLING_VWAP_BAND_TYPE: RollingVwapBandType = 'stdev'

export const DEFAULT_ROLLING_VWAP_BAND_PERCENTAGES: RollingVwapBandPercentages = {
  band1: 0,
  band2: 0,
  band3: 0,
}

/** A larger percentage would put the lower band below zero. */
export const MAX_ROLLING_VWAP_BAND_PERCENTAGE = 100

export const DEFAULT_ROLLING_VWAP_FIXED_TIME_PERIOD: RollingVwapFixedTimePeriod = {
  useFixedTimePeriod: false,
  days: 1,
  hours: 0,
  minutes: 0,
}

export class RollingVwapConfigError extends Error {
  override name = 'RollingVwapConfigError'
}

function isWholeNumber(value: unknown, min: number, max = Infinity): value is number {
  return Number.isInteger(value) && isFiniteNumber(value, min, max)
}

function isFiniteNumber(value: unknown, min: number, max = Infinity): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean'
}

export function isRollingVwapDays(value: unknown): value is number {
  return isWholeNumber(value, 0)
}

export function isRollingVwapHours(value: unknown): value is number {
  return isWholeNumber(value, 0, 23)
}

export function isRollingVwapMinutes(value: unknown): value is number {
  return isWholeNumber(value, 0, 59)
}

export function isRollingVwapMinBars(value: unknown): value is number {
  return isWholeNumber(value, 1)
}

export function isRollingVwapStdevMultiplier(value: unknown): value is number {
  return isFiniteNumber(value, 0)
}

export function isRollingVwapBandPercentage(value: unknown): value is number {
  return isFiniteNumber(value, 0, MAX_ROLLING_VWAP_BAND_PERCENTAGE)
}

export function isRollingVwapBandType(value: unknown): value is RollingVwapBandType {
  return value === 'stdev' || value === 'percentage'
}

/** A field without a `rule` is only checked when a stored record is read. */
type Field<Value> = { isValid: (value: unknown) => value is Value; rule?: string }
type Fields<Settings> = { [Name in keyof Settings]: Field<Settings[Name]> }

const multiplierField: Field<number> = {
  isValid: isRollingVwapStdevMultiplier,
  rule: 'must be a finite number >= 0',
}

const percentageField: Field<number> = {
  isValid: isRollingVwapBandPercentage,
  rule: `must be a finite number from 0 to ${MAX_ROLLING_VWAP_BAND_PERCENTAGE}`,
}

const PERIOD_FIELDS: Fields<RollingVwapFixedTimePeriod> = {
  useFixedTimePeriod: { isValid: isBoolean },
  days: { isValid: isRollingVwapDays, rule: 'must be an integer >= 0' },
  hours: { isValid: isRollingVwapHours, rule: 'must be an integer from 0 to 23' },
  minutes: { isValid: isRollingVwapMinutes, rule: 'must be an integer from 0 to 59' },
}

const MULTIPLIER_FIELDS: Fields<RollingVwapStdevMultipliers> = {
  multiplier1: multiplierField,
  multiplier2: multiplierField,
  multiplier3: multiplierField,
}

const PERCENTAGE_FIELDS: Fields<RollingVwapBandPercentages> = {
  band1: percentageField,
  band2: percentageField,
  band3: percentageField,
}

function readFields<Settings>(
  stored: unknown,
  defaults: Settings,
  fields: Fields<Settings>,
): Settings {
  const record = (stored ?? {}) as { [Name in keyof Settings]?: unknown }
  const settings = {} as Settings
  for (const name in fields) {
    const value = record[name]
    settings[name] = fields[name].isValid(value) ? value : defaults[name]
  }
  return settings
}

function requireValidFields<Settings>(settings: Settings, fields: Fields<Settings>): void {
  for (const name in fields) {
    const { isValid, rule } = fields[name]
    if (rule !== undefined) requireConfig(isValid(settings[name]), `${name} ${rule}`)
  }
}

function requireConfig(isValid: boolean, message: string): void {
  if (!isValid) throw new RollingVwapConfigError(message)
}

export function sanitizeRollingVwapFixedTimePeriod(
  value: unknown,
  defaults: RollingVwapFixedTimePeriod = DEFAULT_ROLLING_VWAP_FIXED_TIME_PERIOD,
): RollingVwapFixedTimePeriod {
  return readFields(value, defaults, PERIOD_FIELDS)
}

export function sanitizeRollingVwapStdevMultipliers(
  value: unknown,
  defaults: RollingVwapStdevMultipliers = DEFAULT_ROLLING_VWAP_STDEV_MULTIPLIERS,
): RollingVwapStdevMultipliers {
  return readFields(value, defaults, MULTIPLIER_FIELDS)
}

export function sanitizeRollingVwapBandPercentages(
  value: unknown,
  defaults: RollingVwapBandPercentages = DEFAULT_ROLLING_VWAP_BAND_PERCENTAGES,
): RollingVwapBandPercentages {
  return readFields(value, defaults, PERCENTAGE_FIELDS)
}

export function sanitizeRollingVwapBandType(
  value: unknown,
  defaults: RollingVwapBandType = DEFAULT_ROLLING_VWAP_BAND_TYPE,
): RollingVwapBandType {
  return isRollingVwapBandType(value) ? value : defaults
}

export function validateRollingVwapFixedTimePeriod(period: RollingVwapFixedTimePeriod): void {
  requireValidFields(period, PERIOD_FIELDS)
}

export function validateRollingVwapStdevMultipliers(
  multipliers: RollingVwapStdevMultipliers,
): void {
  requireValidFields(multipliers, MULTIPLIER_FIELDS)
}

export function validateRollingVwapBandPercentages(percentages: RollingVwapBandPercentages): void {
  requireValidFields(percentages, PERCENTAGE_FIELDS)
}

export function rollingVwapAutoWindowMs(interval: CandleInterval): number {
  return AUTO_WINDOW_MS[interval]
}

export function fixedTimePeriodWindowMs(period: RollingVwapFixedTimePeriod): number {
  return period.days * DAY_MS + period.hours * HOUR_MS + period.minutes * MINUTE_MS
}

export function resolveRollingVwapWindowMs(
  interval: CandleInterval,
  period: RollingVwapFixedTimePeriod,
): number {
  validateRollingVwapFixedTimePeriod(period)
  return period.useFixedTimePeriod
    ? fixedTimePeriodWindowMs(period)
    : rollingVwapAutoWindowMs(interval)
}

export function formatRollingVwapTimePeriodLabel(timeInMs: number): string {
  const wholeMinutesMs = Math.floor(timeInMs / MINUTE_MS) * MINUTE_MS
  if (wholeMinutesMs === AVERAGE_MONTH_MS) return '1M'
  if (wholeMinutesMs === WEEK_MS) return '1W'

  const days = Math.floor(wholeMinutesMs / DAY_MS)
  const hours = Math.floor((wholeMinutesMs % DAY_MS) / HOUR_MS)
  const minutes = (wholeMinutesMs % HOUR_MS) / MINUTE_MS
  // Missing hours leave their place empty, hence the two spaces in "1D  30m".
  return [days && `${days}D`, hours && `${hours}H`, minutes && `${minutes}m`]
    .map((part) => part || '')
    .join(' ')
    .trim()
}

export function normalizeRollingVwapCandles(candles: readonly MarketCandle[]): MarketCandle[] {
  // Loaded history is normally in order already; then neither the map nor the sort is needed.
  const isAscending = candles.every(
    (candle, index) => index === 0 || candles[index - 1]!.time < candle.time,
  )
  if (isAscending) return [...candles]

  const lastByTime = new Map<number, MarketCandle>()
  for (const candle of candles) lastByTime.set(candle.time, candle)
  return [...lastByTime.values()].sort((a, b) => a.time - b.time)
}

function typicalPrice(candle: MarketCandle): number {
  return (candle.high + candle.low + candle.close) / 3
}

/** The upper edge of a band; a negative `size` gives the lower one. */
function bandEdge(vwap: number, stdev: number, size: number, isPercentage: boolean): number {
  return isPercentage ? vwap * (1 + size / 100) : vwap + size * stdev
}

function emptyPoint(time: number): RollingVwapPoint {
  return {
    time,
    vwap: null,
    stdev: null,
    upper1: null,
    lower1: null,
    upper2: null,
    lower2: null,
    upper3: null,
    lower3: null,
  }
}

export function computeRollingVwap(
  candles: readonly MarketCandle[],
  windowMs: number,
  options: RollingVwapComputeOptions = {},
): RollingVwapPoint[] {
  const {
    minBars = DEFAULT_ROLLING_VWAP_MIN_BARS,
    multipliers = DEFAULT_ROLLING_VWAP_STDEV_MULTIPLIERS,
    bandType = DEFAULT_ROLLING_VWAP_BAND_TYPE,
    percentages = DEFAULT_ROLLING_VWAP_BAND_PERCENTAGES,
  } = options
  requireConfig(isFiniteNumber(windowMs, 0), 'windowMs must be a non-negative finite number')
  requireConfig(isRollingVwapMinBars(minBars), 'minBars must be a positive integer')
  validateRollingVwapStdevMultipliers(multipliers)
  requireConfig(isRollingVwapBandType(bandType), 'bandType must be "stdev" or "percentage"')
  validateRollingVwapBandPercentages(percentages)

  const isPercentage = bandType === 'percentage'
  const size1 = isPercentage ? percentages.band1 : multipliers.multiplier1
  const size2 = isPercentage ? percentages.band2 : multipliers.multiplier2
  const size3 = isPercentage ? percentages.band3 : multipliers.multiplier3

  const sorted = normalizeRollingVwapCandles(candles)
  let oldest = 0
  let volumeSum = 0
  let priceVolumeSum = 0
  let squaredPriceVolumeSum = 0

  // The recorded results depend on this order in the last bit: subtract what leaves, then add.
  return sorted.map((candle, index) => {
    const { time, volume } = candle
    const windowStartMs = time * 1000 - windowMs
    while (oldest <= index - minBars && sorted[oldest]!.time * 1000 < windowStartMs) {
      const leaving = sorted[oldest]!
      const leavingPrice = typicalPrice(leaving)
      volumeSum -= leaving.volume
      priceVolumeSum -= leavingPrice * leaving.volume
      squaredPriceVolumeSum -= leaving.volume * leavingPrice * leavingPrice
      oldest += 1
    }
    const price = typicalPrice(candle)
    volumeSum += volume
    priceVolumeSum += price * volume
    squaredPriceVolumeSum += volume * price * price

    const vwap = priceVolumeSum / volumeSum
    const stdev = Math.sqrt(Math.max(0, squaredPriceVolumeSum / volumeSum - vwap * vwap))
    const isUsable =
      volumeSum > 0 &&
      Number.isFinite(volumeSum) &&
      Number.isFinite(priceVolumeSum) &&
      Number.isFinite(squaredPriceVolumeSum) &&
      Number.isFinite(vwap) &&
      Number.isFinite(stdev)
    if (!isUsable) return emptyPoint(time)

    return {
      time,
      vwap,
      stdev,
      upper1: bandEdge(vwap, stdev, size1, isPercentage),
      lower1: bandEdge(vwap, stdev, -size1, isPercentage),
      upper2: bandEdge(vwap, stdev, size2, isPercentage),
      lower2: bandEdge(vwap, stdev, -size2, isPercentage),
      upper3: bandEdge(vwap, stdev, size3, isPercentage),
      lower3: bandEdge(vwap, stdev, -size3, isPercentage),
    }
  })
}

export function computeRollingVwapForInterval(
  candles: readonly MarketCandle[],
  interval: CandleInterval,
  period: RollingVwapFixedTimePeriod = DEFAULT_ROLLING_VWAP_FIXED_TIME_PERIOD,
  options: RollingVwapComputeOptions = {},
): RollingVwapPoint[] {
  return computeRollingVwap(candles, resolveRollingVwapWindowMs(interval, period), options)
}
