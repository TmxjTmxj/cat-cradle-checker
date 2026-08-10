import { describe, expect, it } from 'vitest'
import type { NormalizedLandmark } from '../types/drawing'
import {
  DEFAULT_FINGER_SELECTION,
  fingerExtensionScore,
  getFingerAnchors,
  isFingerExtended,
  selectedFingerCount,
} from './fingerAnchors'

function baseHand(): NormalizedLandmark[] {
  return Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.5, z: 0 }))
}

function extendedHand(): NormalizedLandmark[] {
  const landmarks = baseHand()
  landmarks[0] = { x: 0.5, y: 0.9, z: 0 }

  const fingers = [
    [1, 2, 3, 4, 0.3],
    [5, 6, 7, 8, 0.42],
    [9, 10, 11, 12, 0.5],
    [13, 14, 15, 16, 0.58],
    [17, 18, 19, 20, 0.66],
  ] as const

  for (const [mcp, pip, dip, tip, x] of fingers) {
    landmarks[mcp] = { x, y: 0.62, z: 0 }
    landmarks[pip] = { x, y: 0.45, z: 0 }
    landmarks[dip] = { x, y: 0.3, z: 0 }
    landmarks[tip] = { x, y: 0.16, z: 0 }
  }

  return landmarks
}

function curledHand(): NormalizedLandmark[] {
  const landmarks = extendedHand()
  for (const tip of [4, 8, 12, 16, 20]) {
    landmarks[tip] = { x: landmarks[tip - 2].x, y: 0.72, z: 0 }
  }
  return landmarks
}

function scaleHand(landmarks: NormalizedLandmark[], scale: number): NormalizedLandmark[] {
  return landmarks.map((landmark) => ({
    x: 0.5 + (landmark.x - 0.5) * scale,
    y: 0.5 + (landmark.y - 0.5) * scale,
    z: (landmark.z ?? 0) * scale,
  }))
}

describe('finger anchors', () => {
  it('extracts selected fingertips from one hand', () => {
    const smoothers = new Map()
    const states = new Map()
    const selection = { thumb: false, index: true, middle: true, ring: false, pinky: false }
    getFingerAnchors([extendedHand()], [[{ categoryName: 'Left' }]], selection, 1000, 500, smoothers, states)
    const anchors = getFingerAnchors([extendedHand()], [[{ categoryName: 'Left' }]], selection, 1000, 500, smoothers, states)

    expect(anchors.map((anchor) => anchor.finger)).toEqual(['index', 'middle'])
    expect(anchors).toHaveLength(2)
  })

  it('does not create anchors for curled fingers', () => {
    const anchors = getFingerAnchors(
      [curledHand()],
      [[{ categoryName: 'Left' }]],
      DEFAULT_FINGER_SELECTION,
      1000,
      500,
      new Map(),
    )

    expect(anchors).toHaveLength(0)
  })

  it('distinguishes extended and curled fingers', () => {
    expect(isFingerExtended(extendedHand(), 'index')).toBe(true)
    expect(isFingerExtended(curledHand(), 'index')).toBe(false)
    expect(isFingerExtended(extendedHand(), 'thumb')).toBe(true)
    expect(isFingerExtended(curledHand(), 'thumb')).toBe(false)
  })

  it('keeps extension scores stable when the hand is farther away', () => {
    const nearScore = fingerExtensionScore(extendedHand(), 'thumb')
    const farScore = fingerExtensionScore(scaleHand(extendedHand(), 0.35), 'thumb')

    expect(farScore).toBeGreaterThan(0.58)
    expect(Math.abs(nearScore - farScore)).toBeLessThan(0.08)
  })

  it('keeps a visible anchor stable for a few curled frames before hiding it', () => {
    const smoothers = new Map()
    const states = new Map()
    const selection = { thumb: false, index: true, middle: false, ring: false, pinky: false }

    getFingerAnchors([extendedHand()], [[{ categoryName: 'Left' }]], selection, 1000, 500, smoothers, states)
    const visibleAnchors = getFingerAnchors([extendedHand()], [[{ categoryName: 'Left' }]], selection, 1000, 500, smoothers, states)
    const graceAnchors = getFingerAnchors([curledHand()], [[{ categoryName: 'Left' }]], selection, 1000, 500, smoothers, states)

    expect(visibleAnchors).toHaveLength(1)
    expect(graceAnchors).toHaveLength(1)

    for (let index = 0; index < 4; index += 1) {
      getFingerAnchors([curledHand()], [[{ categoryName: 'Left' }]], selection, 1000, 500, smoothers, states)
    }
    const hiddenAnchors = getFingerAnchors([curledHand()], [[{ categoryName: 'Left' }]], selection, 1000, 500, smoothers, states)

    expect(hiddenAnchors).toHaveLength(0)
  })

  it('counts selected fingers', () => {
    expect(selectedFingerCount(DEFAULT_FINGER_SELECTION)).toBe(5)
  })
})
