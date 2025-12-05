<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# 🎨 StickerGenius AI

[![React](https://img.shields.io/badge/React-19.2.0-blue.svg)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8.2-blue.svg)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.2.0-blue.svg)](https://vitejs.dev/)
[![Docker](https://img.shields.io/badge/Docker-Available-blue.svg)](https://docker.com/)

## 🌟 项目介绍

StickerGenius AI 是一个智能贴纸生成器，利用 Pollinations.AI API 技术，自动裁剪、调整大小和格式化贴纸包，适用于各种社交平台。支持多语言、批量处理和多种导出格式。

### ✨ 核心功能

- 🤖 **AI 智能识别** - 自动识别和裁剪贴纸
- 🎨 **多格式支持** - 支持 GIF、PNG、JPG 等多种格式
- 📱 **批量处理** - 一次性处理多个贴纸文件
- 🌍 **多语言** - 支持中文和英文界面
- ⚙️ **自定义设置** - 可调整贴纸大小、背景移除等参数
- 📦 **批量导出** - 支持 ZIP 打包下载
- 🎬 **视频支持** - 支持视频转贴纸功能

## 🚀 快速开始

### 环境要求

- Node.js 18+ 
- npm 或 yarn
- Docker (可选，用于容器化部署)

### 本地开发

1. **克隆项目**
   ```bash
   git clone https://github.com/your-username/stickergenius-ai.git
   cd stickergenius-ai
   ```

2. **安装依赖**
   ```bash
   npm install
   ```

3. **启动开发服务器**
   ```bash
   npm run dev
   ```
   
   访问 http://localhost:5173 查看应用

### 生产构建

```bash
npm run build
npm run preview
```

## 🐳 Docker 部署

### 使用 Docker 运行

1. **构建镜像**
   ```bash
   docker build -t stickergenius-ai .
   ```

2. **运行容器**
   ```bash
   docker run -p 3000:3000 stickergenius-ai
   ```

### 使用 Docker Compose

```bash
docker-compose up -d
```

## 📁 项目结构

```
stickergenius-ai/
├── components/          # React 组件
│   ├── BgRemovalEditor.tsx    # 背景移除编辑器
│   ├── HeroSection.tsx        # 首页展示区域
│   ├── LanguageSwitcher.tsx   # 语言切换器
│   ├── ResultsView.tsx        # 结果展示视图
│   ├── SettingsModal.tsx      # 设置模态框
│   ├── StickerEditor.tsx      # 贴纸编辑器
│   ├── StickerGenerator.tsx   # 贴纸生成器
│   ├── UploadZone.tsx         # 文件上传区域
│   ├── VideoEditor.tsx        # 视频编辑器
│   └── VideoQueue.tsx         # 视频处理队列
├── services/           # 服务层
│   └── geminiService.ts       # Pollinations AI 服务
├── utils/              # 工具函数
│   ├── gifUtils.ts            # GIF 处理工具
│   ├── imageUtils.ts          # 图片处理工具
│   └── secureStorage.ts       # 安全存储工具
├── locales/            # 国际化文件
│   ├── en.ts                  # 英文翻译
│   └── zh.ts                  # 中文翻译
├── types.ts            # TypeScript 类型定义
├── i18n.ts             # 国际化配置
└── vite.config.ts      # Vite 配置文件
```

## 🔧 技术栈

- **前端框架**: React 19.2.0 + TypeScript 5.8.2
- **构建工具**: Vite 6.2.0
- **UI 框架**: 自定义组件 + Lucide React 图标
- **AI 服务**: Pollinations.AI API（免费使用，无需API密钥）
- **国际化**: i18next + react-i18next
- **文件处理**: JSZip
- **样式**: CSS Modules

## 🌍 国际化支持

目前支持以下语言：
- 🇨🇳 简体中文
- 🇺🇸 英文

## 🔒 环境变量（可选）

| 变量名 | 说明 | 必需 |
|--------|------|------|
| `POLLINATIONS_API_KEY` | Pollinations.AI API 密钥（可选，用于更好的性能） | ❌ |

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📞 联系方式

- 项目地址: https://ai.studio/apps/drive/1WTIw0j6YGoMX3kMjWv3Zuaa0UQcNHnXk
- 问题反馈: 请通过 GitHub Issues 提交

---

<div align="center">
  <p>⭐ 如果这个项目对你有帮助，请给个 Star！</p>
</div>