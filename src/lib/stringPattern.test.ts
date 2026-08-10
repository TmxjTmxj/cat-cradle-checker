import { describe, expect, it } from 'vitest'
import type { FingerAnchor, FingerId } from '../types/drawing'
import { buildStringPattern } from './stringPattern'

function anchor(handKey: string, finger: FingerId, x: number): FingerAnchor {
  return {
    id: `${handKey}-${finger}`,
    handKey,
    handedness: handKey,
    finger,
    label: finger,
    point: { x, y: 100 },
  }
}

describe('string pattern', () => {
  it('waits when there are fewer than two extended anchors', () => {
    const pattern = buildStringPattern([anchor('left', 'index', 100)])

    expect(pattern.mode).toBe('等待伸指')
    expect(pattern.loop).toHaveLength(0)
  })

  it('builds a single-hand loop from selected fingers', () => {
    const pattern = buildStringPattern([anchor('left', 'index', 100), anchor('left', 'middle', 150)])

    expect(pattern.mode).toBe('单手花绳')
    expect(pattern.loop).toHaveLength(2)
  })

  it('builds a two-hand loop without visual support segments', () => {
    const pattern = buildStringPattern([
      anchor('left', 'index', 100),
      anchor('left', 'middle', 150),
      anchor('right', 'index', 500),
      anchor('right', 'middle', 550),
    ])

    expect(pattern.mode).toBe('双手花绳')
    expect(pattern.loop).toHaveLength(4)
    expect(pattern.supportSegments).toHaveLength(0)
  })
})
