import type { FingerAnchor, NormalizedLandmark, Point } from '../types/drawing'
import { normalizedToCanvasPoint } from './gesture'
import type { StringPattern } from './stringPattern'

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [13, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [0, 17],
]

export function prepareCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const rect = canvas.getBoundingClientRect()
  const dpr = window.devicePixelRatio || 1
  const width = Math.max(1, Math.round(rect.width * dpr))
  const height = Math.max(1, Math.round(rect.height * dpr))

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
  }

  const context = canvas.getContext('2d')
  if (!context) {
    throw new Error('Canvas 初始化失败。')
  }

  context.setTransform(dpr, 0, 0, dpr, 0, 0)
  return context
}

export function clearCanvas(context: CanvasRenderingContext2D, canvas: HTMLCanvasElement): void {
  const dpr = window.devicePixelRatio || 1
  context.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr)
}

function drawFlexiblePath(context: CanvasRenderingContext2D, points: Point[], closePath: boolean, curveScale = 0.12): void {
  if (points.length < 2) {
    return
  }

  const pathPoints = closePath && points.length > 2 ? [...points, points[0]] : points

  context.beginPath()
  context.moveTo(pathPoints[0].x, pathPoints[0].y)

  for (let index = 0; index < pathPoints.length - 1; index += 1) {
    const start = pathPoints[index]
    const end = pathPoints[index + 1]
    const dx = end.x - start.x
    const dy = end.y - start.y
    const length = Math.max(1, Math.hypot(dx, dy))
    const normalX = -dy / length
    const normalY = dx / length
    const curve = Math.min(42, Math.max(10, length * curveScale)) * (index % 2 === 0 ? 1 : -1)
    const controlX = (start.x + end.x) / 2 + normalX * curve
    const controlY = (start.y + end.y) / 2 + normalY * curve

    context.quadraticCurveTo(controlX, controlY, end.x, end.y)
  }

  context.stroke()
}

export function drawHandSkeleton(
  context: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  hands: NormalizedLandmark[][],
): void {
  const rect = canvas.getBoundingClientRect()
  clearCanvas(context, canvas)

  for (const landmarks of hands) {
    const points = landmarks.map((landmark) => normalizedToCanvasPoint(landmark, rect.width, rect.height, true))

    context.save()
    context.lineWidth = 2
    context.strokeStyle = 'rgba(37, 230, 200, 0.86)'
    context.fillStyle = 'rgba(255, 255, 255, 0.92)'
    context.shadowColor = 'rgba(37, 230, 200, 0.55)'
    context.shadowBlur = 8

    for (const [from, to] of HAND_CONNECTIONS) {
      const start = points[from]
      const end = points[to]
      if (!start || !end) {
        continue
      }

      context.beginPath()
      context.moveTo(start.x, start.y)
      context.lineTo(end.x, end.y)
      context.stroke()
    }

    for (const point of points) {
      context.beginPath()
      context.arc(point.x, point.y, 3.2, 0, Math.PI * 2)
      context.fill()
    }

    context.restore()
  }
}

export function drawFingerAnchors(
  context: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  anchors: FingerAnchor[],
): void {
  const rect = canvas.getBoundingClientRect()
  clearCanvas(context, canvas)

  context.save()
  context.font = '600 12px system-ui, sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'

  for (const anchor of anchors) {
    const x = Math.max(12, Math.min(rect.width - 12, anchor.point.x))
    const y = Math.max(12, Math.min(rect.height - 12, anchor.point.y))

    context.beginPath()
    context.fillStyle = 'rgba(37, 230, 200, 0.18)'
    context.strokeStyle = '#25e6c8'
    context.lineWidth = 2
    context.arc(x, y, 9, 0, Math.PI * 2)
    context.fill()
    context.stroke()

    context.fillStyle = '#eff6ff'
    context.fillText(anchor.label, x, y - 20)
  }

  context.restore()
}

export function drawStringPattern(
  context: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  pattern: StringPattern,
  color: string,
  thickness: number,
): void {
  clearCanvas(context, canvas)

  if (pattern.loop.length < 2) {
    return
  }

  context.save()
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.shadowColor = color
  context.shadowBlur = 14

  context.strokeStyle = 'rgba(0, 0, 0, 0.42)'
  context.lineWidth = thickness + 7
  drawFlexiblePath(context, pattern.loop, pattern.loop.length > 2)

  context.strokeStyle = color
  context.lineWidth = thickness
  drawFlexiblePath(context, pattern.loop, pattern.loop.length > 2)

  context.shadowBlur = 0
  context.strokeStyle = 'rgba(255, 255, 255, 0.72)'
  context.lineWidth = Math.max(1, thickness * 0.28)
  drawFlexiblePath(context, pattern.loop, pattern.loop.length > 2)

  context.restore()
}
