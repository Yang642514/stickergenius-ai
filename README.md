# StickerGenius AI

浏览器端贴纸处理工具，支持图片、GIF 和视频素材的裁剪、背景去除、尺寸调整、批量导出，并提供可选的 Pollinations AI 识别与生成能力。

[在线体验](https://stickergenius-ai.vercel.app) · [问题反馈](https://github.com/Yang642514/stickergenius-ai/issues)

![StickerGenius AI 主界面](docs/images/stickergenius-overview.png)

## 项目状态

- 当前形态：可直接使用的浏览器端工具
- 技术栈：React、TypeScript、Vite、Nginx
- 本地处理：裁剪、颜色阈值去底、尺寸调整、GIF/视频处理与 ZIP 导出
- 外部依赖：AI 识别和生成能力依赖用户配置的 Pollinations 兼容接口

## 主要能力

- 图片、GIF、视频素材处理
- 自动检测贴纸区域，并支持手动微调
- 基于颜色阈值的本地背景去除
- 尺寸、边距和导出格式调整
- 多个贴纸打包为 ZIP 下载
- 中文和英文界面
- 可选 Pollinations AI 模型、接口地址和 API Key 配置

项目大部分文件处理在浏览器中完成。AI 识别和图片生成会把请求发送到用户在设置页配置的 Pollinations 兼容接口。

## 本地开发

需要 Node.js 18 或更高版本。

```bash
git clone https://github.com/Yang642514/stickergenius-ai.git
cd stickergenius-ai
npm install
npm run dev
```

开发服务器默认运行在 `http://localhost:3000`。

生产构建：

```bash
npm run build
npm run preview
```

## Pollinations 配置

点击应用内的设置按钮，可以配置：

- API Key
- OpenAI 兼容的聊天接口地址
- 文本/视觉模型

默认接口配置在 `services/geminiService.ts`。Pollinations 的访问策略、可用模型和是否需要 API Key 可能随服务方调整，请以其当前服务说明为准。

API Key 只在当前浏览器的 `localStorage` 中进行简单混淆保存，这不是加密，也不能抵御 XSS、浏览器扩展或本机用户读取。不要在不可信设备上保存长期密钥；需要更强安全边界时，应把密钥和模型调用移到服务端。

本项目不支持通过 Vite/Docker 构建环境注入 API Key，避免密钥进入公开前端 bundle。

## Docker

Docker 使用多阶段构建：Node.js 负责构建 Vite，Nginx 提供静态文件。

```bash
docker build -t stickergenius-ai .
docker run --rm -p 3000:80 stickergenius-ai
```

或使用 Compose：

```bash
docker compose up -d --build
```

访问 `http://localhost:3000`。

## 项目结构

```text
components/              React 组件和编辑器
services/                Pollinations API 调用
utils/                   图片、GIF 和本地存储工具
locales/                 中英文文案
Dockerfile               Vite 构建 + Nginx 静态镜像
nginx-static.conf        SPA 静态服务配置
```

## 已知边界

- 浏览器中的 API Key 只能做本地混淆，不能视为安全保管。
- 部分 GIF/视频处理依赖浏览器能力和第三方 CDN，离线环境下可能不可用。
- AI 输出质量和模型可用性取决于外部 Pollinations 服务。

## 许可证

本项目采用 [MIT License](LICENSE)。第三方依赖和外部服务仍受各自条款约束。
