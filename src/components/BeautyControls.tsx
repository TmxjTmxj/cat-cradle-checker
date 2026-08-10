import { Sparkles } from 'lucide-react'
import type { BeautyOptions } from '../lib/beautify'
import { DEFAULT_BEAUTY_OPTIONS } from '../lib/beautify'

interface BeautyControlsProps {
  options: BeautyOptions
  onChange: (options: BeautyOptions) => void
}

export function BeautyControls({ options, onChange }: BeautyControlsProps) {
  function toggleEnabled(): void {
    onChange({ ...options, enabled: !options.enabled })
  }

  function setSmooth(value: number): void {
    onChange({ ...options, smoothIntensity: value })
  }

  function setWhiten(value: number): void {
    onChange({ ...options, whitenIntensity: value })
  }

  function resetDefaults(): void {
    onChange({ ...DEFAULT_BEAUTY_OPTIONS, enabled: true })
  }

  return (
    <div className="beauty-tools" aria-label="画面美化">
      <button
        type="button"
        className={`beauty-toggle ${options.enabled ? 'beauty-active' : ''}`}
        onClick={toggleEnabled}
        aria-pressed={options.enabled}
      >
        <Sparkles size={14} />
        {options.enabled ? '美颜中' : '美颜'}
      </button>

      {options.enabled && (
        <>
          <label className="beauty-slider">
            <span className="beauty-label">磨皮</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={options.smoothIntensity}
              onChange={(e) => setSmooth(Number(e.target.value))}
            />
            <span className="beauty-value">{Math.round(options.smoothIntensity * 100)}%</span>
          </label>

          <label className="beauty-slider">
            <span className="beauty-label">美白</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={options.whitenIntensity}
              onChange={(e) => setWhiten(Number(e.target.value))}
            />
            <span className="beauty-value">{Math.round(options.whitenIntensity * 100)}%</span>
          </label>

          <button
            type="button"
            className="beauty-reset"
            onClick={resetDefaults}
            title="恢复默认"
          >
            默认
          </button>
        </>
      )}
    </div>
  )
}
