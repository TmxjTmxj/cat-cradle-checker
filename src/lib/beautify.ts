/**
 * 轻度美颜 + 锐化处理模块 (v2 — GPU 加速版)
 *
 * 核心思路（类美图秀秀）：
 *  - 磨皮 = 高斯模糊 + 透明度混合（高频分离去瑕疵）
 *  - 色彩调节 = CSS filter 走 GPU 合成器，零 JS 运算
 *  - 模糊用 Canvas 2D context.filter API（GPU 加速）
 *  - 完全不碰 getImageData/putImageData
 */

export interface BeautyOptions {
  enabled: boolean
  /** 磨皮强度 0-1（默认 0.30，皮肤柔化明显但不失细节） */
  smoothIntensity: number
  /** 美白强度 0-1（默认 0.40，提亮肤色但不假白） */
  whitenIntensity: number
}

/** 美颜默认参数 —— 轻度效果，感受得到但不夸张 */
export const DEFAULT_BEAUTY_OPTIONS: BeautyOptions = {
  enabled: false,
  smoothIntensity: 0.30,
  whitenIntensity: 0.40,
}

// ── 复用离屏画布，避免每帧分配 ──

const _pool = new Map<string, HTMLCanvasElement>()

function getOffscreen(key: string, w: number, h: number): CanvasRenderingContext2D {
  let c = _pool.get(key)
  if (!c || c.width !== w || c.height !== h) {
    c = document.createElement('canvas')
    c.width = w
    c.height = h
    _pool.set(key, c)
  }
  const ctx = c.getContext('2d')!
  // 确保临时画布没有残余变换
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  return ctx
}

// ── 工具函数 ──

/**
 * 在画布上绘制水平镜像的视频帧（匹配自拍视角）
 */
export function drawMirrored(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  w: number,
  h: number,
): void {
  ctx.save()
  ctx.translate(w, 0)
  ctx.scale(-1, 1)
  ctx.drawImage(video, 0, 0, w, h)
  ctx.restore()
}

// ── 主入口 ──

/**
 * 处理当前视频帧并绘制到目标画布。
 *
 * 处理步骤（仅在 enabled 时执行）：
 *  1. 绘制镜像视频帧 → displayCtx
 *  2. 磨皮：离屏画布做高斯模糊，以一定透明度叠回原图
 *     （等效于 原图 × (1-α) + 模糊图 × α，模糊半径越大磨皮越强）
 *  3. 色彩增强通过 CSS filter 在 <canvas> 元素上处理（App.tsx 中设置）
 *
 * @returns 实际像素尺寸（用于设置 CSS filter 的参考）
 */
export function processVideoFrame(
  displayCtx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  displayCanvas: HTMLCanvasElement,
  cssWidth: number,
  cssHeight: number,
  options: BeautyOptions,
): void {
  // 1. 绘制镜像视频（总是执行，保证画面显示）
  drawMirrored(displayCtx, video, cssWidth, cssHeight)

  if (!options.enabled) {
    return
  }

  // 2. 磨皮：GPU 加速模糊 + 混合
  if (options.smoothIntensity > 0.01) {
    applySkinSmoothing(displayCtx, displayCanvas, cssWidth, cssHeight, options.smoothIntensity)
  }
}

// ── 磨皮实现 ──

/**
 * 磨皮：高斯模糊离屏绘制 + 透明度混合
 *
 * 等效公式：result = original × (1 - α) + blurred × α
 * 实现方式：
 *   1. 把当前画布内容复制到离屏画布 A
 *   2. 在离屏画布 B 上以 filter=blur(R) 绘制 A，得到模糊版
 *   3. 在 displayCtx 上以 globalAlpha=α 叠回模糊版
 *
 * 这种"原图叠模糊"就是高频分离的简化版：
 *   模糊层 = 低频（皮肤基底）
 *   原图 - 模糊层 = 高频（纹理细节）
 *   透明度混合 = 控制高频保留比例
 */
function applySkinSmoothing(
  displayCtx: CanvasRenderingContext2D,
  displayCanvas: HTMLCanvasElement,
  cssWidth: number,
  cssHeight: number,
  intensity: number,
): void {
  const pw = displayCanvas.width    // 实际像素宽
  const ph = displayCanvas.height   // 实际像素高

  // 模糊半径：与强度成正比，2-10px 范围
  // 强度 0.1 → 半径 ~2.8，强度 0.5 → 半径 ~6，强度 1.0 → 半径 ~10
  const blurRadius = 2 + intensity * 8

  // 混合透明度：强度映射到 0.2-0.55 范围
  // 强度 0.1 → α≈0.23，强度 0.5 → α≈0.38，强度 1.0 → α≈0.55
  const mixAlpha = 0.2 + intensity * 0.35

  // 离屏画布 A：复制当前帧（原图）
  const octxA = getOffscreen('smooth-a', pw, ph)
  octxA.drawImage(displayCanvas, 0, 0)

  // 离屏画布 B：生成模糊版
  // 使用 Canvas 2D filter API（GPU 加速），代替手写卷积
  const octxB = getOffscreen('smooth-b', pw, ph)
  octxB.clearRect(0, 0, pw, ph)
  octxB.filter = `blur(${blurRadius}px)`
  octxB.drawImage(octxA.canvas, 0, 0)
  octxB.filter = 'none'

  // 在原画布上以透明度叠回模糊版
  // 注意：displayCtx 已有 DPR 变换，drawImage 的坐标是 CSS 像素
  displayCtx.save()
  displayCtx.globalAlpha = mixAlpha
  displayCtx.drawImage(octxB.canvas, 0, 0, cssWidth, cssHeight)
  displayCtx.restore()
}
