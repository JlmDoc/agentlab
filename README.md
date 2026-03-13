# AgentLab - AI Agent 可视化实验室

多模型并行对比平台，支持 OpenAI GPT-5.4、Anthropic Claude Opus 4.6、DeepSeek V4、智谱 GLM-5 四大模型实时流式对比。

## 功能特性

- **多模型并行对比** - 同时向多个 AI 模型发送相同 Prompt，实时对比响应
- **流式输出** - SSE 实时流式响应，无需等待完整回复
- **Thinking 模式** - 支持 Claude/GPT 的思考过程可视化
- **成本估算** - 实时预估 Token 消耗和 API 调用成本
- **模型切换** - 灵活选择参与对比的模型组合
- **响应式设计** - 适配桌面和移动端

## 技术栈

| 类别 | 技术 |
|------|------|
| 框架 | Next.js 16 (App Router) |
| 前端 | React 19, TypeScript |
| 样式 | Tailwind CSS 4 |
| 状态管理 | Zustand |
| AI SDK | OpenAI SDK, Anthropic SDK |
| 速率限制 | Upstash Ratelimit |
| 部署 | Vercel Edge Runtime |

## 快速开始

### 1. 克隆项目

```bash
git clone https://github.com/your-username/agentlab.git
cd agentlab
```

### 2. 安装依赖

```bash
npm install
```

### 3. 配置环境变量

复制环境变量模板：

```bash
cp .env.example .env.local
```

编辑 `.env.local`，填入你的 API Keys：

```env
# OpenAI API
OPENAI_API_KEY=sk-your-openai-key

# Anthropic API
ANTHROPIC_API_KEY=sk-ant-your-anthropic-key

# DeepSeek API
DEEPSEEK_API_KEY=sk-your-deepseek-key

# GLM API (智谱AI)
GLM_API_KEY=your-glm-key

# Upstash Redis (用于速率限制)
UPSTASH_REDIS_REST_URL=https://your-redis.upstash.io
UPSTASH_REDIS_REST_TOKEN=your-token
```

### 4. 启动开发服务器

```bash
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000) 查看应用。

## 环境变量配置

| 变量名 | 必填 | 说明 |
|--------|------|------|
| `OPENAI_API_KEY` | 可选 | OpenAI API Key，用于 GPT-5.4 |
| `ANTHROPIC_API_KEY` | 可选 | Anthropic API Key，用于 Claude Opus 4.6 |
| `DEEPSEEK_API_KEY` | 可选 | DeepSeek API Key |
| `GLM_API_KEY` | 可选 | 智谱 AI API Key |
| `UPSTASH_REDIS_REST_URL` | 推荐 | Upstash Redis URL，用于速率限制 |
| `UPSTASH_REDIS_REST_TOKEN` | 推荐 | Upstash Redis Token |

> **注意**: 至少配置一个模型的 API Key 才能使用应用。配置 Upstash Redis 可启用速率限制，防止滥用。

## 支持的模型

| 模型 | Provider | 思考模式 | 工具调用 | 视觉 | 价格 (输入/输出) |
|------|----------|----------|----------|------|------------------|
| GPT-5.4 | OpenAI | ✅ | ✅ | ✅ | $2.5/15 MTok |
| Claude Opus 4.6 | Anthropic | ✅ | ✅ | ✅ | $5/25 MTok |
| DeepSeek V3 | DeepSeek | ❌ | ✅ | ❌ | $0.27/1.1 MTok |
| GLM-4 | 智谱AI | ❌ | ✅ | ✅ | $0.1/0.1 MTok |

## 部署说明

### Vercel 部署（推荐）

1. Fork 本项目到你的 GitHub
2. 在 [Vercel](https://vercel.com) 导入项目
3. 配置环境变量（Settings → Environment Variables）
4. 点击 Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/your-username/agentlab)

### 手动部署

```bash
# 构建
npm run build

# 启动生产服务器
npm run start
```

### Docker 部署

```dockerfile
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
EXPOSE 3000
CMD ["node", "server.js"]
```

## 安全特性

- **API Key 隔离** - 所有密钥仅在服务端使用，前端零暴露
- **输入验证** - Prompt 长度限制（最大 10,000 字符）
- **速率限制** - 基于 IP 的请求频率限制（10 次/分钟）
- **模型白名单** - 仅允许预定义的模型 ID

## 开发指南

```bash
# 开发模式
npm run dev

# 类型检查
npx tsc --noEmit

# 代码检查
npm run lint

# 构建
npm run build
```

## 许可证

MIT License

## 致谢

- [Next.js](https://nextjs.org/)
- [OpenAI](https://openai.com/)
- [Anthropic](https://www.anthropic.com/)
- [DeepSeek](https://www.deepseek.com/)
- [智谱AI](https://www.zhipuai.cn/)
