export async function startCamera(video: HTMLVideoElement): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('当前浏览器不支持摄像头 API，请使用最新版 Chrome、Edge 或 Safari。')
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'user',
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    })

    video.srcObject = stream
    await video.play()
    return stream
  } catch (error) {
    if (error instanceof DOMException) {
      if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
        throw new Error('摄像头权限未授权。请允许浏览器访问摄像头后刷新页面。')
      }

      if (error.name === 'NotFoundError' || error.name === 'OverconstrainedError') {
        throw new Error('未检测到可用摄像头。请连接摄像头后重试。')
      }
    }

    throw new Error('摄像头启动失败，请检查浏览器权限和设备占用情况。')
  }
}

export function stopCamera(stream: MediaStream | null): void {
  stream?.getTracks().forEach((track) => track.stop())
}
