import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'

const LOCAL_WASM_URL = `${import.meta.env.BASE_URL}mediapipe/wasm`
const LOCAL_MODEL_URL = `${import.meta.env.BASE_URL}mediapipe/models/hand_landmarker.task`

async function createLandmarkerWithDelegate(delegate: 'GPU' | 'CPU'): Promise<HandLandmarker> {
  const vision = await FilesetResolver.forVisionTasks(LOCAL_WASM_URL)

  return HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: LOCAL_MODEL_URL,
      delegate,
    },
    runningMode: 'VIDEO',
    numHands: 2,
    minHandDetectionConfidence: 0.5,
    minHandPresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  })
}

export async function createHandLandmarker(): Promise<HandLandmarker> {
  try {
    return await createLandmarkerWithDelegate('GPU')
  } catch (gpuError) {
    console.warn('GPU 手部识别初始化失败，改用 CPU 推理。', gpuError)

    try {
      return await createLandmarkerWithDelegate('CPU')
    } catch (cpuError) {
      console.error(cpuError)
      throw new Error('手部识别模型加载失败。请确认本地模型资源完整，然后刷新页面重试。')
    }
  }
}
