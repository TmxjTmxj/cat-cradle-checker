import { describe, expect, it } from 'vitest'
import type { NormalizedLandmark } from '../types/drawing'
import { getPinchGesture, gestureLabel, normalizedToCanvasPoint } from './gesture'

function createLandmarks(thumbX: number, indexX: number): NormalizedLandmark[] {
  return Array.from({ length: 21 }, (_, index) => ({
    x: index === 4 ? thumbX : index === 8 ? indexX : 0.5,
    y: index === 0 ? 0.7 : index === 9 ? 0.42 : 0.5,
    z: 0,
  }))
}

describe('gesture helpers', () => {
  it('detects a pinch when thumb and index finger are close', () => {
    const gesture = getPinchGesture(createLandmarks(0.51, 0.53))

    expect(gesture?.isPinching).toBe(true)
    expect(gesture?.name).toBe('pinch')
  })

  it('detects hover when thumb and index finger are separated', () => {
    const gesture = getPinchGesture(createLandmarks(0.22, 0.78))

    expect(gesture?.isPinching).toBe(false)
    expect(gesture?.name).toBe('hover')
  })

  it('mirrors normalized coordinates for selfie mode', () => {
    expect(normalizedToCanvasPoint({ x: 0.25, y: 0.5 }, 800, 600, true)).toEqual({ x: 600, y: 300 })
  })

  it('returns Chinese labels for UI state', () => {
    expect(gestureLabel('pinch')).toBe('捏合')
    expect(gestureLabel('none')).toBe('未检测')
  })
})
