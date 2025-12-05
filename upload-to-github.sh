# GitHub CLI 上传脚本
# 使用说明：
# 1. 确保已安装 GitHub CLI: https://cli.github.com/
# 2. 运行: gh auth login 进行身份验证
# 3. 修改下面的配置变量
# 4. 运行此脚本: ./upload-to-github.sh

#!/bin/bash

# 配置变量
REPO_NAME="stickergenius-ai"
REPO_DESCRIPTION="AI-powered sticker generator with multi-language support and batch processing capabilities"
REPO_VISIBILITY="public"  # 或 "private"
GITHUB_USERNAME="your-username"  # 替换为你的 GitHub 用户名

# 检查 GitHub CLI 是否已安装
if ! command -v gh &> /dev/null; then
    echo "❌ GitHub CLI 未安装。请先安装: https://cli.github.com/"
    exit 1
fi

# 检查是否已登录
if ! gh auth status &> /dev/null; then
    echo "❌ 请先运行 'gh auth login' 进行身份验证"
    exit 1
fi

echo "🚀 开始创建 GitHub 仓库..."

# 创建新仓库
echo "📦 创建仓库: $REPO_NAME"
gh repo create "$REPO_NAME" \
    --description "$REPO_DESCRIPTION" \
    --$REPO_VISIBILITY \
    --remote=origin \
    --push=false

if [ $? -eq 0 ]; then
    echo "✅ 仓库创建成功!"
else
    echo "❌ 仓库创建失败，可能已存在或网络问题"
    exit 1
fi

# 初始化 git 仓库（如果还没有）
if [ ! -d ".git" ]; then
    echo "📁 初始化本地 Git 仓库..."
    git init
    git branch -M main
fi

# 添加远程仓库
echo "🔗 添加远程仓库..."
git remote add origin "https://github.com/$GITHUB_USERNAME/$REPO_NAME.git" 2>/dev/null || true

# 添加所有文件
echo "📋 添加文件到 Git..."
git add .

# 创建初始提交
echo "💾 创建初始提交..."
git commit -m "Initial commit: StickerGenius AI - AI-powered sticker generator with Docker support"

# 推送到 GitHub
echo "📤 推送到 GitHub..."
git push -u origin main

if [ $? -eq 0 ]; then
    echo "✅ 推送成功!"
    echo "🌐 仓库地址: https://github.com/$GITHUB_USERNAME/$REPO_NAME"
    
    # 创建发布
    echo "📝 创建 GitHub 发布..."
    gh release create v1.0.0 \
        --title "StickerGenius AI v1.0.0" \
        --notes "🎉 StickerGenius AI 初始版本发布！

✨ 功能特性：
- AI 智能贴纸识别和裁剪
- 多语言支持（中文/英文）
- 批量处理和导出
- Docker 容器化部署
- 视频转贴纸功能

🐳 Docker 支持：
- 包含 Dockerfile 和 docker-compose.yml
- 支持快速部署和扩展

🔗 快速开始：
1. 克隆仓库: git clone https://github.com/$GITHUB_USERNAME/$REPO_NAME.git
2. 安装依赖: npm install
3. 配置 API 密钥
4. 运行应用: npm run dev

详细文档请查看 README.md" \
        --latest
    
    echo "🎊 发布创建完成！"
else
    echo "❌ 推送失败，请检查网络连接和权限"
    exit 1
fi

echo "✨ 所有操作完成！项目已成功上传到 GitHub"