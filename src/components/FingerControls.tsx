import type { CSSProperties } from 'react'
import { Cable, MousePointer2 } from 'lucide-react'
import { BeautyControls } from './BeautyControls'
import type { BeautyOptions } from '../lib/beautify'
import type { FingerId, FingerSelection } from '../types/drawing'
import { DEFAULT_FINGER_SELECTION, FINGER_LABELS, FINGER_ORDER, selectedFingerCount } from '../lib/fingerAnchors'

interface FingerControlsProps {
  selection: FingerSelection
  stringColor: string
  stringThickness: number
  anchorCount: number
  mode: string
  beautyOptions: BeautyOptions
  onSelectionChange: (selection: FingerSelection) => void
  onStringColorChange: (color: string) => void
  onStringThicknessChange: (size: number) => void
  onBeautyOptionsChange: (options: BeautyOptions) => void
}

interface SwatchStyle extends CSSProperties {
  '--swatch': string
}

export function FingerControls({
  selection,
  stringColor,
  stringThickness,
  anchorCount,
  mode,
  beautyOptions,
  onSelectionChange,
  onStringColorChange,
  onStringThicknessChange,
  onBeautyOptionsChange,
}: FingerControlsProps) {
  const checkedCount = selectedFingerCount(selection)

  function toggleFinger(finger: FingerId): void {
    onSelectionChange({
      ...selection,
      [finger]: !selection[finger],
    })
  }

  return (
    <footer className="toolbar">
      <div className="tool-group finger-picker" aria-label="选择要连接的手指">
        <span className="tool-label">
          <MousePointer2 size={14} />
          手指
        </span>
        {FINGER_ORDER.map((finger) => (
          <label key={finger} className="finger-toggle" data-active={selection[finger]}>
            <input type="checkbox" checked={selection[finger]} onChange={() => toggleFinger(finger)} />
            <span>{FINGER_LABELS[finger]}</span>
          </label>
        ))}
        <button
          type="button"
          className="text-button"
          onClick={() => onSelectionChange(checkedCount === FINGER_ORDER.length ? {
            thumb: false,
            index: false,
            middle: false,
            ring: false,
            pinky: false,
          } : DEFAULT_FINGER_SELECTION)}
        >
          {checkedCount === FINGER_ORDER.length ? '全不选' : '全选'}
        </button>
      </div>

      <div className="tool-group string-tools">
        <label className="color-control">
          <span className="tool-label">绳色</span>
          <input
            className="color-picker"
            type="color"
            value={stringColor}
            title="花绳颜色"
            aria-label="花绳颜色"
            style={{ '--swatch': stringColor } as SwatchStyle}
            onChange={(event) => onStringColorChange(event.target.value)}
          />
        </label>

        <label className="brush-control">
          <span className="tool-label">绳粗</span>
          <input
            type="range"
            min="2"
            max="18"
            value={stringThickness}
            onChange={(event) => onStringThicknessChange(Number(event.target.value))}
          />
          <span className="brush-value">{stringThickness}px</span>
        </label>
      </div>

      <BeautyControls options={beautyOptions} onChange={onBeautyOptionsChange} />

      <div className="tool-group status-copy">
        <Cable size={18} />
        <span>
          {mode} · 锚点 {anchorCount}
        </span>
        <span className="privacy-note">本地识别，不上传摄像头画面</span>
      </div>
    </footer>
  )
}
