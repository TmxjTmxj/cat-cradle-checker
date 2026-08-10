import { Activity, Hand, Sparkles } from 'lucide-react'

interface StatusBarProps {
  fps: number
  handCount: number
  anchorCount: number
  mode: string
  modelReady: boolean
}

export function StatusBar({ fps, handCount, anchorCount, mode, modelReady }: StatusBarProps) {
  return (
    <header className="status-bar">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          <Sparkles size={17} />
        </span>
        <span>花绳检查</span>
      </div>

      <div className="metrics" aria-live="polite">
        <span className="metric">
          <Activity size={15} />
          FPS <strong>{modelReady ? fps.toFixed(0) : '--'}</strong>
        </span>
        <span className="metric">
          <Hand size={15} />
          手数 <strong>{handCount}</strong>
        </span>
        <span className="metric">
          锚点 <strong>{anchorCount}</strong>
        </span>
        <span className="metric" data-live={mode !== '等待手指'}>
          模式 <strong>{mode}</strong>
        </span>
      </div>
    </header>
  )
}
