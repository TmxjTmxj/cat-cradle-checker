import type {
  FingerAnchor,
  FingerId,
  FingerSelection,
  FingerVisibilityState,
  NormalizedLandmark,
  Point,
} from '../types/drawing'
import { normalizedToCanvasPoint } from './gesture'
import { SmoothPointFilter } from './smoothing'

export const FINGER_ORDER: FingerId[] = ['thumb', 'index', 'middle', 'ring', 'pinky']

export const DEFAULT_FINGER_SELECTION: FingerSelection = {
  thumb: true,
  index: true,
  middle: true,
  ring: true,
  pinky: true,
}

export const FINGER_LABELS: Record<FingerId, string> = {
  thumb: '拇指',
  index: '食指',
  middle: '中指',
  ring: '无名指',
  pinky: '小指',
}

const FINGER_TIPS: Record<FingerId, number> = {
  thumb: 4,
  index: 8,
  middle: 12,
  ring: 16,
  pinky: 20,
}

const FINGER_JOINTS: Record<FingerId, [number, number, number, number]> = {
  thumb: [1, 2, 3, 4],
  index: [5, 6, 7, 8],
  middle: [9, 10, 11, 12],
  ring: [13, 14, 15, 16],
  pinky: [17, 18, 19, 20],
}

const APPEAR_STABILITY = 0.62
const DISAPPEAR_STABILITY = 0.05

interface HandednessCategory {
  categoryName?: string
}

export function selectedFingerCount(selection: FingerSelection): number {
  return FINGER_ORDER.reduce((total, finger) => total + (selection[finger] ? 1 : 0), 0)
}

function landmarkDistance(a: NormalizedLandmark, b: NormalizedLandmark): number {
  return Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0))
}

function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value))
}

function scoreAbove(value: number, low: number, high: number): number {
  return clamp((value - low) / (high - low))
}

export function fingerExtensionScore(landmarks: NormalizedLandmark[], finger: FingerId): number {
  const wrist = landmarks[0]
  const [mcpIndex, pipIndex, dipIndex, tipIndex] = FINGER_JOINTS[finger]
  const mcp = landmarks[mcpIndex]
  const pip = landmarks[pipIndex]
  const dip = landmarks[dipIndex]
  const tip = landmarks[tipIndex]

  if (!wrist || !mcp || !pip || !dip || !tip) {
    return 0
  }

  const tipFromWrist = landmarkDistance(wrist, tip)
  const dipFromWrist = landmarkDistance(wrist, dip)
  const pipFromWrist = landmarkDistance(wrist, pip)
  const mcpToTip = landmarkDistance(mcp, tip)
  const segmentLength = Math.max(landmarkDistance(mcp, pip) + landmarkDistance(pip, dip) + landmarkDistance(dip, tip), 0.0001)
  const straightness = segmentLength > 0 ? mcpToTip / segmentLength : 0

  if (finger === 'thumb') {
    const indexMcp = landmarks[5]
    const pinkyMcp = landmarks[17]
    if (!indexMcp || !pinkyMcp) {
      return 0
    }

    const palmWidth = Math.max(landmarkDistance(indexMcp, pinkyMcp), 0.015)
    const palmCenter = {
      x: (wrist.x + indexMcp.x + pinkyMcp.x) / 3,
      y: (wrist.y + indexMcp.y + pinkyMcp.y) / 3,
      z: ((wrist.z ?? 0) + (indexMcp.z ?? 0) + (pinkyMcp.z ?? 0)) / 3,
    }
    const tipFromPalm = landmarkDistance(tip, palmCenter)
    const dipFromPalm = landmarkDistance(dip, palmCenter)
    const lateralFromIndex = landmarkDistance(tip, indexMcp)
    const openScore = scoreAbove(tipFromPalm / palmWidth, 0.5, 0.82)
    const jointScore = scoreAbove(tipFromPalm / Math.max(dipFromPalm, 0.0001), 1.02, 1.22)
    const lateralScore = scoreAbove(lateralFromIndex / palmWidth, 0.28, 0.52)
    const straightScore = scoreAbove(straightness, 0.68, 0.86)

    return openScore * 0.32 + jointScore * 0.26 + lateralScore * 0.22 + straightScore * 0.2
  }

  const tipPastDipScore = scoreAbove(tipFromWrist / Math.max(dipFromWrist, 0.0001), 1.0, 1.12)
  const tipPastPipScore = scoreAbove(tipFromWrist / Math.max(pipFromWrist, 0.0001), 1.05, 1.22)
  const straightScore = scoreAbove(straightness, 0.66, 0.86)
  return tipPastDipScore * 0.34 + tipPastPipScore * 0.28 + straightScore * 0.38
}

export function isFingerExtended(landmarks: NormalizedLandmark[], finger: FingerId): boolean {
  return fingerExtensionScore(landmarks, finger) >= 0.58
}

function getVisibilityState(states: Map<string, FingerVisibilityState>, id: string): FingerVisibilityState {
  const existing = states.get(id)
  if (existing) {
    return existing
  }

  const created = {
    visible: false,
    stability: 0,
    lastPoint: null,
  }
  states.set(id, created)
  return created
}

function updateVisibilityState(state: FingerVisibilityState, extensionScore: number): boolean {
  if (extensionScore >= 0.62) {
    state.stability = clamp(state.stability + 0.36)
  } else if (extensionScore >= 0.45) {
    state.stability = clamp(state.stability + (state.visible ? -0.035 : 0.08))
  } else {
    state.stability = clamp(state.stability - 0.16)
  }

  if (state.stability >= APPEAR_STABILITY) {
    state.visible = true
  } else if (state.stability <= DISAPPEAR_STABILITY) {
    state.visible = false
    state.lastPoint = null
  }

  return state.visible
}

export function getFingerAnchors(
  hands: NormalizedLandmark[][],
  handednesses: HandednessCategory[][] | undefined,
  selection: FingerSelection,
  width: number,
  height: number,
  smoothers: Map<string, SmoothPointFilter>,
  visibilityStates: Map<string, FingerVisibilityState> = new Map(),
): FingerAnchor[] {
  return hands.flatMap((landmarks, handIndex) => {
    const handedness = handednesses?.[handIndex]?.[0]?.categoryName ?? `Hand ${handIndex + 1}`
    const handKey = `${handedness}-${handIndex}`

    return FINGER_ORDER.flatMap((finger) => {
      if (!selection[finger]) {
        return []
      }

      const landmark = landmarks[FINGER_TIPS[finger]]
      if (!landmark) {
        return []
      }

      const id = `${handKey}-${finger}`
      const state = getVisibilityState(visibilityStates, id)
      const extensionScore = fingerExtensionScore(landmarks, finger)
      const rawExtended = extensionScore >= 0.45
      const visible = updateVisibilityState(state, extensionScore)

      if (!visible) {
        return []
      }

      if (!smoothers.has(id)) {
        smoothers.set(id, new SmoothPointFilter({ minAlpha: 0.12, maxAlpha: 0.34, snapDistance: 260 }))
      }

      const rawPoint = normalizedToCanvasPoint(landmark, width, height, true)
      const point = rawExtended ? (smoothers.get(id)?.filter(rawPoint) ?? rawPoint) : state.lastPoint
      if (!point) {
        return []
      }
      state.lastPoint = point

      return [
        {
          id,
          handKey,
          handedness,
          finger,
          label: FINGER_LABELS[finger],
          point,
        },
      ]
    })
  })
}

export function averageAnchorX(anchors: FingerAnchor[]): number {
  if (anchors.length === 0) {
    return 0
  }

  return anchors.reduce((sum, anchor) => sum + anchor.point.x, 0) / anchors.length
}

export function sortAnchorsByFinger(anchors: FingerAnchor[]): FingerAnchor[] {
  return [...anchors].sort((a, b) => FINGER_ORDER.indexOf(a.finger) - FINGER_ORDER.indexOf(b.finger))
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}
