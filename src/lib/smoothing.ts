import type { Point } from '../types/drawing'

export interface SmoothPointOptions {
  minAlpha?: number
  maxAlpha?: number
  snapDistance?: number
}

export class SmoothPointFilter {
  private lastPoint: Point | null = null
  private readonly minAlpha: number
  private readonly maxAlpha: number
  private readonly snapDistance: number

  constructor(options: SmoothPointOptions = {}) {
    this.minAlpha = options.minAlpha ?? 0.24
    this.maxAlpha = options.maxAlpha ?? 0.58
    this.snapDistance = options.snapDistance ?? 140
  }

  reset(point?: Point): void {
    this.lastPoint = point ?? null
  }

  filter(point: Point): Point {
    if (!this.lastPoint) {
      this.lastPoint = point
      return point
    }

    const distance = Math.hypot(point.x - this.lastPoint.x, point.y - this.lastPoint.y)
    const dynamicAlpha = this.minAlpha + Math.min(distance / this.snapDistance, 1) * (this.maxAlpha - this.minAlpha)

    const smoothed = {
      x: this.lastPoint.x + (point.x - this.lastPoint.x) * dynamicAlpha,
      y: this.lastPoint.y + (point.y - this.lastPoint.y) * dynamicAlpha,
    }

    this.lastPoint = smoothed
    return smoothed
  }
}
