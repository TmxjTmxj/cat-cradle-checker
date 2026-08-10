# 花绳检查 · Cat Cradle Checker

> 浏览器里的手指锚点与翻花绳连接原型 —— 摄像头画面默认水平镜像，使用 MediaPipe 在浏览器本地实时检测最多两只手，把勾选的手指变成锚点，在线生成翻花绳连接。

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.x-3178c6?logo=typescript&logoColor=white)](package.json)
[![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)](package.json)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](package.json)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-Tasks%20Vision-ff6c37?logo=mediapipe&logoColor=white)](package.json)

---

## ✨ 功能特性

| 特性 | 说明 |
| --- | --- |
| 📷 **本地实时检测** | MediaPipe 手部关键点推理在浏览器内完成，摄像头画面不上传任何服务器 |
| 🖐️ **最多两只手** | 同时识别并跟踪双手，关键点与骨架实时叠加 |
| 🎯 **手指锚点** | 底部勾选手指（拇指 / 食指 / 中指 / 无名指 / 小指），只有**伸展状态**的手指才成为锚点 |
| 🧵 **翻花绳连接** | 单手按顺序连接；双手组成闭合连接，并在相同手指之间添加辅助线 |
| 🪞 **自拍镜像** | 画面默认水平镜像，符合自拍习惯 |
| 📊 **状态栏** | 实时显示 FPS、检测手数、锚点数量与当前模式 |
| 🎨 **外观调节** | 自定义连接线颜色、粗细与画面美白效果 |
| 📦 **离线可用** | MediaPipe WASM 与手部模型本地托管，运行时优先从本地站点加载 |

## 🖼️ 演示

![演示截图](https://raw.githubusercontent.com/<YOUR_USERNAME>/cat-cradle-checker/main/docs/demo.png)

<!-- 替换上方链接：将 docs/demo.png 截图放入仓库后即可正常显示 -->

## 🚀 快速开始

### 环境要求

- Node.js ≥ 20
- 浏览器：支持 `getUserMedia` 与 WebAssembly（Chrome / Edge / Firefox 均可）

### 安装与启动

```bash
# 1. 安装依赖
npm install

# 2. 启动开发服务器
npm run dev
```

打开终端显示的本地地址（默认 `http://localhost:5173`），浏览器会请求摄像头权限，请选择**允许**。

### 构建与测试

```bash
npm run build     # 类型检查 + 生产构建（输出到 dist/）
npm run preview   # 本地预览生产构建
npm run test      # 运行单元测试（vitest）
npm run lint      # 代码规范检查（oxlint）
```

## 🕹️ 使用方法

1. 允许摄像头权限后，画面会按自拍习惯**水平镜像**显示。
2. 伸出一只或两只手，画面会实时叠加**手部关键点与骨架**。
3. 在底部**勾选要参与花绳连接的手指**（拇指、食指、中指、无名指、小指）。
4. 只有**被勾选且处于伸展状态**的手指才会成为花绳锚点；手指收起或握拳时，对应连接线消失。
5. 伸指判断使用**相对比例 + 稳定度缓存**，手离摄像头远近变化或轻微移动时不易频繁断联。
6. 连接模式：
   - **单手**：花绳按手指顺序连接已勾选的指尖。
   - **双手**：花绳把两只手的已勾选指尖组成**闭合连接**，并在相同手指之间添加**辅助连接线**。

> 💡 顶部状态栏会提示当前模式；通过底部面板可随时调整连接线颜色、粗细与美白强度。

## 🔒 隐私说明

- 摄像头画面**仅在当前浏览器内**参与 MediaPipe 推理与 Canvas 渲染，**不会被应用上传**。
- MediaPipe WASM 与手部模型文件本地托管于 `public/mediapipe/`，运行时优先从本地站点加载，不依赖 CDN。
- 本项目**不包含任何网络请求、不收集任何用户数据、不使用任何追踪器**。

## 🧰 技术栈

| 类别 | 技术 |
| --- | --- |
| 前端框架 | [React 19](https://react.dev) + TypeScript |
| 构建工具 | [Vite 8](https://vitejs.dev) |
| 视觉推理 | [MediaPipe Tasks Vision](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) |
| 测试 | [Vitest](https://vitest.dev) |
| 规范检查 | [oxlint](https://oxc.rs) |
| 图标 | [lucide-react](https://lucide.dev) |

## 📁 项目结构

```
├── index.html                 # 入口页面
├── public/
│   ├── favicon.svg
│   └── mediapipe/             # 本地托管的 MediaPipe WASM 与手部模型
├── src/
│   ├── main.tsx               # React 入口
│   ├── App.tsx                # 应用主逻辑：渲染循环、画布编排、状态管理
│   ├── components/
│   │   ├── FingerControls.tsx # 手指勾选与外观调节面板
│   │   ├── StatusBar.tsx      # FPS / 手数 / 锚点数 / 模式状态栏
│   │   └── BeautyControls.tsx # 画面美白控制
│   ├── lib/
│   │   ├── camera.ts          # 摄像头权限、启动与停止
│   │   ├── handLandmarker.ts  # MediaPipe 手部关键点模型加载
│   │   ├── fingerAnchors.ts   # 手指选择、指尖锚点抽取与平滑
│   │   ├── gesture.ts         # 手指伸展状态判断
│   │   ├── smoothing.ts       # 指尖锚点平滑（稳定度缓存）
│   │   ├── stringPattern.ts   # 单手 / 双手花绳连接模式生成
│   │   ├── beautify.ts        # 画面美化（美白）
│   │   ├── canvasDrawing.ts   # Canvas 适配、骨架 / 锚点 / 花绳渲染
│   │   └── *.test.ts          # 各模块单元测试
│   └── types/drawing.ts       # 共享类型定义
└── vite.config.ts
```

## ✅ 测试

核心逻辑均配有单元测试：

- `fingerAnchors.test.ts` —— 锚点抽取与平滑
- `gesture.test.ts` —— 伸指判断
- `smoothing.test.ts` —— 平滑算法
- `stringPattern.test.ts` —— 花绳连接模式

```bash
npm run test
```

## 🗺️ 路线图

- [x] 双手检测与闭合花绳连接
- [x] 手指伸展状态过滤
- [x] 指尖锚点平滑与防抖
- [x] 本地化 MediaPipe 模型托管
- [ ] 手势识别（翻花绳经典图案判定）
- [ ] 姿势 / 头肩检测
- [ ] 移动端体验优化与 PWA
- [ ] 连接线动态动画（翻绳过程动画）

## 📄 许可证

[MIT](LICENSE)
