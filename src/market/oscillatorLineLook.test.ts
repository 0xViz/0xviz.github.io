import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { ISeriesApi } from 'lightweight-charts'
import { setThresholdFillData, updateThresholdFillPoint } from './oscillatorLineLook.ts'

type Point = { time: number; value: number; topFillColor2?: string }

function fakeFill() {
  let points: Point[] = []
  const series = {
    setData: (data: Point[]) => {
      points = [...data]
    },
    update: (point: Point) => {
      const index = points.findIndex(({ time }) => time === point.time)
      if (index < 0) points.push(point)
      else points[index] = point
    },
  }
  return {
    series: series as unknown as ISeriesApi<'Baseline'>,
    filled: () => points.filter((point) => point.topFillColor2 === undefined).map(({ time }) => time),
  }
}

const isBeyond = (value: number) => value >= 70

describe('threshold fill points', () => {
  it('fills only the excursion and the segments that cross the level', () => {
    const { series, filled } = fakeFill()
    const values = [50, 60, 75, 80, 60, 50]
    setThresholdFillData(series, values.map((value, time) => ({ time, value })), isBeyond)
    assert.deepEqual(filled(), [1, 2, 3])
  })

  it('fills the crossing segment when a live value passes the level', () => {
    const { series, filled } = fakeFill()
    setThresholdFillData(series, [{ time: 1, value: 50 }, { time: 2, value: 60 }], isBeyond)
    updateThresholdFillPoint(series, { time: 2, value: 65 }, isBeyond)
    assert.deepEqual(filled(), [])
    updateThresholdFillPoint(series, { time: 2, value: 72 }, isBeyond)
    assert.deepEqual(filled(), [1, 2])
    updateThresholdFillPoint(series, { time: 3, value: 60 }, isBeyond)
    updateThresholdFillPoint(series, { time: 4, value: 71 }, isBeyond)
    assert.deepEqual(filled(), [1, 2, 3, 4])
  })
})
