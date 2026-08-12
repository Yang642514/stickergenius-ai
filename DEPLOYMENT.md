# StickerGenius AI 部署说明

这是一个纯前端 Vite 应用。生产部署只需要构建 `dist/` 并由静态服务器提供文件。

## Docker Compose

```bash
git clone https://github.com/Yang642514/stickergenius-ai.git
cd stickergenius-ai
docker compose up -d --build
```

访问 `http://localhost:3000`。

## Docker

```bash
docker build -t stickergenius-ai .
docker run --rm -p 3000:80 --name stickergenius-ai stickergenius-ai
```

镜像采用两阶段构建：

1. `node:22-alpine` 安装依赖并运行 `npm run build`。
2. `nginx:1.27-alpine` 提供 `dist/` 静态文件。

## API Key 边界

不要通过 Docker 环境变量或 Vite 构建参数传入 Pollinations API Key。任何注入前端构建的密钥都会出现在浏览器可读取的 JavaScript 中。

需要使用 Key 时，由最终用户在应用设置页中填写。该值仅在浏览器本地混淆保存，不是真正加密。生产环境如需集中管理密钥，应增加后端代理，由服务端持有密钥并限制请求权限。

## 更新

```bash
git pull origin main
docker compose down
docker compose up -d --build
```

## 健康检查

```bash
docker compose ps
curl -f http://localhost:3000
```

Docker 镜像自带基于 Nginx 首页的健康检查。
