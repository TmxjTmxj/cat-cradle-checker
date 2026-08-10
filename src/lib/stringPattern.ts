import type { FingerAnchor, Point } from '../types/drawing'
import { averageAnchorX, sortAnchorsByFinger } from './fingerAnchors'

export interface StringPattern {
  loop: Point[]
  supportSegments: Array<[Point, Point]>
  anchorIds: string[]
  mode: '等待伸指' | '单手花绳' | '双手花绳'
}

function groupByHand(anchors: FingerAnchor[]): FingerAnchor[][] {
  const groups = new Map<string, FingerAnchor[]>()
  for (const anchor of anchors) {
    groups.set(anchor.handKey, [...(groups.get(anchor.handKey) ?? []), anchor])
  }

  return [...groups.values()].sort((a, b) => averageAnchorX(a) - averageAnchorX(b))
}

export function buildStringPattern(anchors: FingerAnchor[]): StringPattern {
  const groups = groupByHand(anchors)

  if (anchors.length < 2 || groups.length === 0) {
    return {
      loop: [],
      supportSegments: [],
      anchorIds: anchors.map((anchor) => anchor.id),
      mode: '等待伸指',
    }
  }

  if (groups.length === 1) {
    const ordered = sortAnchorsByFinger(groups[0])
    return {
      loop: ordered.map((anchor) => anchor.point),
      supportSegments: [],
      anchorIds: ordered.map((anchor) => anchor.id),
      mode: '单手花绳',
    }
  }

  const left = sortAnchorsByFinger(groups[0])
  const right = sortAnchorsByFinger(groups[1])
  const loop = [...left, ...right.toReversed()].map((anchor) => anchor.point)

  return {
    loop,
    supportSegments: [],
    anchorIds: [...left, ...right].map((anchor) => anchor.id),
    mode: '双手花绳',
  }
}
