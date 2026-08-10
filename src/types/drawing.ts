export interface Point {
  x: number
  y: number
}

export interface Stroke {
  id: string
  color: string
  size: number
  points: Point[]
}

export interface NormalizedLandmark {
  x: number
  y: number
  z?: number
}

export type FingerId = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky'

export type FingerSelection = Record<FingerId, boolean>

export interface FingerAnchor {
  id: string
  handKey: string
  handedness: string
  finger: FingerId
  label: string
  point: Point
}

export interface FingerVisibilityState {
  visible: boolean
  stability: number
  lastPoint: Point | null
}
