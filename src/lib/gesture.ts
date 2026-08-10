import type { NormalizedLandmark, Point } from '../types/drawing'

const THUMB_TIP = 4
const INDEX_TIP = 8
const WRIST = 0
const MIDDLE_MCP = 9

export type GestureName = 'none' | 'hover' | 'pinch'

export interface PinchGesture {
  name: GestureName
  isPinching: boolean
  distance: number
  threshold: number
  indexTip: NormalizedLandmark
  thumbTip: NormalizedLandmark
}

function distance3d(a: NormalizedLandmark, b: NormalizedLandmark): number {
  const zA = a.z ?? 0
  const zB = b.z ?? 0
  return Math.hypot(a.x - b.x, a.y - b.y, zA - zB)
}

export function getPinchGesture(landmarks: NormalizedLandmark[]): PinchGesture | null {
  const indexTip = landmarks[INDEX_TIP]
  const thumbTip = landmarks[THUMB_TIP]
  const wrist = landmarks[WRIST]
  const middleMcp = landmarks[MIDDLE_MCP]

  if (!indexTip || !thumbTip || !wrist || !middleMcp) {
    return null
  }

  const palmScale = Math.max(distance3d(wrist, middleMcp), 0.08)
  const threshold = Math.max(0.04, palmScale * 0.42)
  const distance = distance3d(indexTip, thumbTip)
  const isPinching = distance <= threshold

  return {
    name: isPinching ? 'pinch' : 'hover',
    isPinching,
    distance,
    threshold,
    indexTip,
    thumbTip,
  }
}

export function normalizedToCanvasPoint(
  point: NormalizedLandmark,
  width: number,
  height: number,
  mirror = true,
): Point {
  return {
    x: (mirror ? 1 - point.x : point.x) * width,
    y: point.y * height,
  }
}

export function gestureLabel(name: GestureName): string {
  if (name === 'pinch') {
    return '捏合'
  }

  if (name === 'hover') {
    return '悬停'
  }

  return '未检测'
}
