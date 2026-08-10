import { useCallback, useEffect, useRef, useState } from 'react'
import './App.css'
import { FingerControls } from './components/FingerControls'
import { StatusBar } from './components/StatusBar'
import { DEFAULT_BEAUTY_OPTIONS, processVideoFrame } from './lib/beautify'
import type { BeautyOptions } from './lib/beautify'
import { startCamera, stopCamera } from './lib/camera'
import { drawFingerAnchors, drawHandSkeleton, drawStringPattern, prepareCanvas } from './lib/canvasDrawing'
import { DEFAULT_FINGER_SELECTION, getFingerAnchors } from './lib/fingerAnchors'
import { createHandLandmarker } from './lib/handLandmarker'
import { buildStringPattern } from './lib/stringPattern'
import { SmoothPointFilter } from './lib/smoothing'
import type { FingerSelection } from './types/drawing'

type RuntimeStatus = 'loading' | 'ready' | 'error'

function App() {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const videoProcessedRef = useRef<HTMLCanvasElement | null>(null)
  const stringCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const skeletonCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const anchorCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const smoothersRef = useRef(new Map<string, SmoothPointFilter>())
  const visibilityStatesRef = useRef(new Map())
  const selectionRef = useRef<FingerSelection>(DEFAULT_FINGER_SELECTION)
  const stringColorRef = useRef('#25e6c8')
  const stringThicknessRef = useRef(8)
  const beautyOptionsRef = useRef<BeautyOptions>(DEFAULT_BEAUTY_OPTIONS)
  const lastFrameRef = useRef(0)
  const fpsRef = useRef(0)
  const lastUiUpdateRef = useRef(0)

  const [selection, setSelection] = useState<FingerSelection>(DEFAULT_FINGER_SELECTION)
  const [stringColor, setStringColor] = useState(stringColorRef.current)
  const [stringThickness, setStringThickness] = useState(stringThicknessRef.current)
  const [fps, setFps] = useState(0)
  const [handCount, setHandCount] = useState(0)
  const [anchorCount, setAnchorCount] = useState(0)
  const [mode, setMode] = useState('等待伸指')
  const [beautyOptions, setBeautyOptions] = useState<BeautyOptions>(DEFAULT_BEAUTY_OPTIONS)
  const [status, setStatus] = useState<RuntimeStatus>('loading')
  const [error, setError] = useState<string | null>(null)

  const prepareAllCanvases = useCallback(() => {
    for (const canvas of [stringCanvasRef.current, skeletonCanvasRef.current, anchorCanvasRef.current]) {
      if (canvas) {
        prepareCanvas(canvas)
      }
    }
  }, [])

  useEffect(() => {
    selectionRef.current = selection
  }, [selection])

  useEffect(() => {
    stringColorRef.current = stringColor
  }, [stringColor])

  useEffect(() => {
    stringThicknessRef.current = stringThickness
  }, [stringThickness])

  useEffect(() => {
    beautyOptionsRef.current = beautyOptions
  }, [beautyOptions])

  // 美颜色彩调节：通过 CSS filter 应用在画布元素上（GPU 合成器，零 JS 开销）
  useEffect(() => {
    const el = videoProcessedRef.current
    if (!el) return

    if (!beautyOptions.enabled) {
      el.style.filter = 'none'
      return
    }

    const w = beautyOptions.whitenIntensity
    // 美白 = bright + contrast + 轻微饱和增强
    const b = 1 + w * 0.15   // 1.0~1.06
    const c = 1 + w * 0.12   // 1.0~1.048
    const s = 1 + w * 0.08   // 1.0~1.032
    el.style.filter = `brightness(${b.toFixed(3)}) contrast(${c.toFixed(3)}) saturate(${s.toFixed(3)})`
  }, [beautyOptions])

  useEffect(() => {
    const observedCanvas = stringCanvasRef.current
    if (!observedCanvas) {
      return
    }

    const observer = new ResizeObserver(prepareAllCanvases)
    observer.observe(observedCanvas)
    return () => observer.disconnect()
  }, [prepareAllCanvases])

  useEffect(() => {
    let cancelled = false
    let animationId = 0
    let stream: MediaStream | null = null
    let landmarker: Awaited<ReturnType<typeof createHandLandmarker>> | null = null

    const loop = () => {
      if (
        cancelled ||
        !videoRef.current ||
        !stringCanvasRef.current ||
        !skeletonCanvasRef.current ||
        !anchorCanvasRef.current ||
        !landmarker
      ) {
        return
      }

      const now = performance.now()
      const video = videoRef.current
      const stringCanvas = stringCanvasRef.current
      const skeletonCanvas = skeletonCanvasRef.current
      const anchorCanvas = anchorCanvasRef.current

      if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        const result = landmarker.detectForVideo(video, now)
        const hands = result.landmarks.slice(0, 2)
        const rect = stringCanvas.getBoundingClientRect()

        // ── 视频画面美化处理 ──
        const processedCanvas = videoProcessedRef.current
        if (processedCanvas) {
          const pCtx = prepareCanvas(processedCanvas)
          const pRect = processedCanvas.getBoundingClientRect()
          processVideoFrame(pCtx, video, processedCanvas, pRect.width, pRect.height, beautyOptionsRef.current)
        }

        const anchors = getFingerAnchors(
          hands,
          result.handednesses,
          selectionRef.current,
          rect.width,
          rect.height,
          smoothersRef.current,
          visibilityStatesRef.current,
        )
        const pattern = buildStringPattern(anchors)

        drawHandSkeleton(prepareCanvas(skeletonCanvas), skeletonCanvas, hands)
        drawStringPattern(
          prepareCanvas(stringCanvas),
          stringCanvas,
          pattern,
          stringColorRef.current,
          stringThicknessRef.current,
        )
        drawFingerAnchors(prepareCanvas(anchorCanvas), anchorCanvas, anchors)

        if (lastFrameRef.current > 0) {
          const instantFps = 1000 / Math.max(1, now - lastFrameRef.current)
          fpsRef.current = fpsRef.current === 0 ? instantFps : fpsRef.current * 0.86 + instantFps * 0.14
        }
        lastFrameRef.current = now

        if (now - lastUiUpdateRef.current > 180) {
          lastUiUpdateRef.current = now
          setFps(fpsRef.current)
          setHandCount(hands.length)
          setAnchorCount(anchors.length)
          setMode(pattern.mode)
        }
      }

      animationId = requestAnimationFrame(loop)
    }

    async function boot() {
      try {
        setStatus('loading')
        setError(null)

        if (!videoRef.current) {
          throw new Error('视频元素初始化失败。')
        }

        stream = await startCamera(videoRef.current)
        if (cancelled) {
          return
        }

        landmarker = await createHandLandmarker()
        if (cancelled) {
          return
        }

        setStatus('ready')
        prepareAllCanvases()
        animationId = requestAnimationFrame(loop)
      } catch (caught) {
        if (cancelled) {
          return
        }
        setStatus('error')
        setError(caught instanceof Error ? caught.message : '应用启动失败，请刷新页面重试。')
      }
    }

    void boot()

    return () => {
      cancelled = true
      cancelAnimationFrame(animationId)
      stopCamera(stream)
      landmarker?.close()
    }
  }, [prepareAllCanvases])

  return (
    <main className="app-shell">
      <StatusBar fps={fps} handCount={handCount} anchorCount={anchorCount} mode={mode} modelReady={status === 'ready'} />

      <section className="stage" aria-label="摄像头画面与花绳连接">
        <video ref={videoRef} playsInline muted />
        <canvas ref={videoProcessedRef} className="video-processed" />
        <div className="stage-grid" aria-hidden="true" />
        <canvas ref={stringCanvasRef} className="string-canvas" />
        <canvas ref={skeletonCanvasRef} className="skeleton-canvas" />
        <canvas ref={anchorCanvasRef} className="anchor-canvas" />
        {(status === 'loading' || error) && (
          <div className="message-panel" role={error ? 'alert' : 'status'}>
            <strong>{error ? '启动失败' : '正在准备摄像头和手部模型'}</strong>
            <span>{error ?? '勾选手指后，花绳会连接识别到的对应指尖。'}</span>
          </div>
        )}
      </section>

      <FingerControls
        selection={selection}
        stringColor={stringColor}
        stringThickness={stringThickness}
        anchorCount={anchorCount}
        mode={mode}
        beautyOptions={beautyOptions}
        onSelectionChange={setSelection}
        onStringColorChange={setStringColor}
        onStringThicknessChange={setStringThickness}
        onBeautyOptionsChange={setBeautyOptions}
      />
    </main>
  )
}

export default App
