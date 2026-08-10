import { describe, expect, it } from 'vitest'
import { SmoothPointFilter } from './smoothing'

describe('SmoothPointFilter', () => {
  it('keeps the first point unchanged', () => {
    const filter = new SmoothPointFilter()

    expect(filter.filter({ x: 10, y: 20 })).toEqual({ x: 10, y: 20 })
  })

  it('damps small landmark jitter', () => {
    const filter = new SmoothPointFilter({ minAlpha: 0.25, maxAlpha: 0.5, snapDistance: 100 })
    filter.filter({ x: 100, y: 100 })
    const next = filter.filter({ x: 104, y: 100 })

    expect(next.x).toBeGreaterThan(100)
    expect(next.x).toBeLessThan(104)
  })

  it('can reset to a new starting point', () => {
    const filter = new SmoothPointFilter()
    filter.filter({ x: 0, y: 0 })
    filter.reset({ x: 50, y: 50 })

    const next = filter.filter({ x: 60, y: 50 })
    expect(next.x).toBeGreaterThan(50)
    expect(next.x).toBeLessThan(60)
  })
})
