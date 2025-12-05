# StickerGenius AI 部署指南

## 🚀 快速部署

### 方式一：使用 Docker Compose (推荐)

1. **克隆项目**
   ```bash
   git clone https://github.com/your-username/stickergenius-ai.git
   cd stickergenius-ai
   ```

2. **配置环境变量（可选）**
   ```bash
   cp .env.example .env
   # 编辑 .env 文件，可选择设置 POLLINATIONS_API_KEY（需要用户自行申请）
   # 申请地址：https://pollinations.ai/
   ```

3. **启动服务**
   ```bash
   docker-compose up -d
   ```

4. **访问应用**
   - 直接访问: http://localhost:3000
   - 使用 Nginx 代理: http://localhost (需要启用 with-proxy profile)

### 方式二：使用 Docker

1. **构建镜像**
   ```bash
   docker build -t stickergenius-ai .
   ```

2. **运行容器**
   ```bash
   docker run -d -p 3000:3000 --name stickergenius-ai stickergenius-ai
   ```

### 方式三：传统部署

1. **安装依赖**
   ```bash
   npm install
   ```

2. **构建项目**
   ```bash
   npm run build
   ```

3. **运行应用**
   ```bash
   npm run preview
   ```

## 🔧 环境变量

| 变量名 | 说明 | 默认值 | 必需 |
|--------|------|--------|------|
| POLLINATIONS_API_KEY | Pollinations API 密钥（用户自行申请） | - | ❌ |
| PORT | 应用端口 | 3000 | ❌ |
| NODE_ENV | 运行环境 | production | ❌ |

> **注意**: Pollinations API 需要用户自行申请 API 密钥。申请地址：https://pollinations.ai/

## 🐳 Docker 配置

### 使用 Nginx 反向代理

要使用 Nginx 作为反向代理，运行：
```bash
docker-compose --profile with-proxy up -d
```

### 查看日志

```bash
# 查看应用日志
docker-compose logs -f stickergenius-ai

# 查看所有服务日志
docker-compose logs -f
```

### 停止服务

```bash
docker-compose down

# 同时删除数据卷
docker-compose down -v
```

## 🔄 更新部署

### 拉取最新代码

```bash
git pull origin main
```

### 重新构建并部署

```bash
# 使用 Docker Compose
docker-compose down
docker-compose build --no-cache
docker-compose up -d

# 或者使用 Docker
docker stop stickergenius-ai
docker rm stickergenius-ai
docker build -t stickergenius-ai .
docker run -d -p 3000:3000 --name stickergenius-ai stickergenius-ai
```

## 🛡️ 安全建议

1. **API 密钥保护（可选）**
   - 如果使用 API 密钥，不要在代码中硬编码
   - 使用环境变量传递敏感信息
   - 定期轮换 API 密钥

2. **容器安全**
   - 使用非 root 用户运行应用
   - 定期更新基础镜像
   - 扫描镜像漏洞

3. **网络安全**
   - 使用 HTTPS 在生产环境
   - 配置适当的 CORS 策略
   - 限制文件上传大小

## 📊 监控和健康检查

### Docker 健康检查

应用包含内置的健康检查，可以通过以下方式查看：
```bash
docker-compose ps
```

### 手动健康检查

```bash
curl -f http://localhost:3000 || echo "应用未响应"
```

## 🐛 故障排除

### 常见问题

1. **容器启动失败**
   - 检查端口是否被占用
   - 验证环境变量配置
   - 查看容器日志

2. **API 调用失败**
   - 验证 POLLINATIONS_API_KEY 是否正确（如果使用）
   - 检查网络连接
   - 查看 API 配额限制

3. **构建失败**
   - 确保 Node.js 版本兼容
   - 清除 npm 缓存
   - 重新安装依赖

### 获取帮助

- 查看日志: `docker-compose logs`
- 访问项目: https://github.com/your-username/stickergenius-ai
- 提交 Issue: https://github.com/your-username/stickergenius-ai/issues