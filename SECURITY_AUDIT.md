# AgentLab 安全审查报告

> **审查日期**: 2026-03-13
> **审查人**: 虾宝十号（安全审计师）
> **项目版本**: v0.1.0
> **审查范围**: API Key 安全、代码安全、依赖安全、数据安全

---

## 一、执行摘要

| 类别 | 状态 | 风险等级 |
|------|------|----------|
| API Key 安全 | ✅ 通过 | 低 |
| 代码安全 | ⚠️ 需改进 | 中 |
| 依赖安全 | ✅ 通过 | 低 |
| 数据安全 | ⚠️ 需改进 | 中 |

**总体评价**: 项目在 API Key 管理方面表现优秀，核心安全架构符合最佳实践。但在输入验证、速率限制等方面存在改进空间。

---

## 二、详细审查结果

### 2.1 API Key 安全 ✅

#### 检查项

| 检查项 | 结果 | 说明 |
|--------|------|------|
| `.env.example` 配置 | ✅ 通过 | 使用占位符 `sk-xxx`，无真实密钥 |
| `.gitignore` 配置 | ✅ 通过 | 包含 `.env*`，忽略所有环境变量文件 |
| `.env.local` 存在性 | ✅ 通过 | 不存在（符合预期，不应提交） |
| 前端代码暴露 | ✅ 通过 | 前端无任何 API Key 引用 |
| 硬编码密钥 | ✅ 通过 | 源码中无硬编码密钥 |

#### 代码验证

**API Key 使用方式（正确）**:
```typescript
// src/lib/models/adapters/openai.ts
private getClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY environment variable is not set');
  }
  return new OpenAI({ apiKey });
}
```

**环境变量示例（正确）**:
```bash
# .env.example
OPENAI_API_KEY=sk-xxx
ANTHROPIC_API_KEY=sk-ant-xxx
DEEPSEEK_API_KEY=sk-xxx
GLM_API_KEY=xxx
```

**Git 忽略配置（正确）**:
```gitignore
# env files (can opt-in for committing if needed)
.env*
```

#### 结论

API Key 安全管理符合最佳实践：
- 所有密钥通过环境变量管理
- 前端零暴露，仅在服务端 API Routes 中使用
- `.gitignore` 正确配置，防止意外提交

---

### 2.2 代码安全 ⚠️

#### 检查项

| 检查项 | 结果 | 说明 |
|--------|------|------|
| `dangerouslySetInnerHTML` | ✅ 通过 | 未使用 |
| `eval` / `Function(` | ✅ 通过 | 未使用 |
| XSS 防护 | ✅ 通过 | React 默认转义 |
| 输入验证 | ⚠️ 需改进 | 验证存在但不完整 |
| 错误处理 | ✅ 通过 | 有错误边界和错误状态 |

#### 发现的问题

##### 问题 1: 输入验证不完整（中风险）

**位置**: `src/app/api/chat/route.ts`

**现状**:
```typescript
// 仅验证存在性和类型
if (!prompt || typeof prompt !== 'string') {
  return NextResponse.json({ error: 'Missing or invalid prompt' }, { status: 400 });
}
```

**问题**:
- 无长度限制（可能导致成本失控）
- 无内容过滤（可能包含恶意内容）
- 无频率限制（可能被滥用）

**修复建议**:
```typescript
const MAX_PROMPT_LENGTH = 10000; // 10K 字符

if (!prompt || typeof prompt !== 'string') {
  return NextResponse.json({ error: 'Missing or invalid prompt' }, { status: 400 });
}

if (prompt.length > MAX_PROMPT_LENGTH) {
  return NextResponse.json(
    { error: `Prompt too long. Maximum ${MAX_PROMPT_LENGTH} characters.` },
    { status: 400 }
  );
}

// 可选：内容过滤
const suspiciousPatterns = [/<script>/i, /javascript:/i, /on\w+=/i];
for (const pattern of suspiciousPatterns) {
  if (pattern.test(prompt)) {
    return NextResponse.json(
      { error: 'Prompt contains disallowed content' },
      { status: 400 }
    );
  }
}
```

##### 问题 2: 缺少速率限制（中风险）

**位置**: `src/app/api/chat/route.ts`

**现状**: 架构文档中提到使用 Upstash Ratelimit，但代码中未实现。

**依赖已安装**:
```json
"@upstash/ratelimit": "^2.0.8",
"@upstash/redis": "^1.37.0"
```

**修复建议**:
```typescript
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, '1 m'), // 10 次/分钟
  analytics: true,
  prefix: 'agentlab',
});

export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for') || 'unknown';
  const { success, limit, reset, remaining } = await ratelimit.limit(ip);
  
  if (!success) {
    return NextResponse.json(
      { error: 'Rate limit exceeded', resetTime: new Date(reset).toISOString() },
      { 
        status: 429,
        headers: {
          'X-RateLimit-Limit': limit.toString(),
          'X-RateLimit-Remaining': remaining.toString(),
          'X-RateLimit-Reset': reset.toString(),
        },
      }
    );
  }
  
  // 继续处理...
}
```

##### 问题 3: 模型 ID 验证不严格（低风险）

**位置**: `src/app/api/chat/route.ts`

**现状**:
```typescript
if (!modelIds || !Array.isArray(modelIds) || modelIds.length === 0) {
  return NextResponse.json({ error: 'Missing or invalid modelIds' }, { status: 400 });
}
```

**修复建议**:
```typescript
const VALID_MODEL_IDS = ['gpt-5.4', 'claude-4.6', 'deepseek', 'glm'];

if (!modelIds || !Array.isArray(modelIds) || modelIds.length === 0) {
  return NextResponse.json({ error: 'Missing or invalid modelIds' }, { status: 400 });
}

const invalidModels = modelIds.filter(id => !VALID_MODEL_IDS.includes(id));
if (invalidModels.length > 0) {
  return NextResponse.json(
    { error: `Invalid model IDs: ${invalidModels.join(', ')}` },
    { status: 400 }
  );
}
```

---

### 2.3 依赖安全 ✅

#### npm audit 结果

```json
{
  "vulnerabilities": {
    "info": 0,
    "low": 0,
    "moderate": 0,
    "high": 0,
    "critical": 0,
    "total": 0
  },
  "dependencies": {
    "prod": 393,
    "dev": 278,
    "total": 706
  }
}
```

**结论**: 无已知漏洞，依赖安全状况良好。

#### 关键依赖版本

| 依赖 | 版本 | 状态 |
|------|------|------|
| next | 16.1.6 | ✅ 最新 |
| react | 19.2.3 | ✅ 最新 |
| openai | 6.27.0 | ✅ 最新 |
| @anthropic-ai/sdk | 0.78.0 | ✅ 最新 |
| typescript | 5.x | ✅ 最新 |

---

### 2.4 数据安全 ⚠️

#### 检查项

| 检查项 | 结果 | 说明 |
|--------|------|------|
| 敏感信息日志 | ✅ 通过 | 日志中无敏感信息 |
| 用户数据处理 | ✅ 通过 | 仅 localStorage，无持久化 |
| API Key 日志 | ✅ 通过 | 未记录到日志 |
| 成本展示 | ✅ 通过 | 仅展示预估成本 |

#### 发现的问题

##### 问题 4: 缺少成本上限控制（中风险）

**现状**: 前端显示预估成本，但无硬性上限。

**修复建议**:
```typescript
// src/app/api/chat/route.ts
const MAX_COST_PER_REQUEST = 1.0; // $1.00

// 在调用模型前估算成本
const estimatedCost = estimateTotalCost(prompt, modelIds);
if (estimatedCost > MAX_COST_PER_REQUEST) {
  return NextResponse.json(
    { error: `Estimated cost ($${estimatedCost.toFixed(4)}) exceeds limit ($${MAX_COST_PER_REQUEST})` },
    { status: 400 }
  );
}
```

##### 问题 5: 缺少请求超时控制（低风险）

**现状**: 模型调用有 60s 超时，但整体请求无超时。

**修复建议**:
```typescript
// 使用 AbortController
const controller = new AbortController();
const timeout = setTimeout(() => controller.abort(), 90000); // 90s 总超时

try {
  // ... 处理请求
} finally {
  clearTimeout(timeout);
}
```

---

## 三、安全风险矩阵

| 风险 | 概率 | 影响 | 等级 | 状态 |
|------|------|------|------|------|
| API Key 泄露 | 低 | 高 | 🟡 中 | 已缓解 |
| 成本失控 | 中 | 高 | 🟠 中高 | 需修复 |
| 速率滥用 | 中 | 中 | 🟡 中 | 需修复 |
| XSS 攻击 | 低 | 中 | 🟢 低 | 已缓解 |
| 依赖漏洞 | 低 | 高 | 🟡 中 | 已缓解 |

---

## 四、修复优先级

### P0 - 立即修复

1. **实现速率限制** - 防止滥用和成本失控
2. **添加输入长度限制** - 防止超大请求

### P1 - 短期修复

3. **添加成本上限控制** - 防止意外高额费用
4. **完善模型 ID 验证** - 防止无效请求

### P2 - 长期优化

5. **添加请求超时控制** - 提升稳定性
6. **实现请求日志审计** - 便于问题追踪

---

## 五、安全最佳实践建议

### 5.1 部署前检查清单

- [ ] 确认 `.env.local` 未提交到 Git
- [ ] 在 Vercel 配置环境变量
- [ ] 实现速率限制
- [ ] 添加输入验证
- [ ] 设置成本预警

### 5.2 运维建议

1. **API Key 轮换**: 建议每 90 天轮换一次
2. **成本监控**: 设置 Vercel Analytics 或自定义监控
3. **错误追踪**: 集成 Sentry 等错误追踪服务
4. **日志审计**: 定期检查异常请求模式

### 5.3 安全响应计划

| 场景 | 响应措施 |
|------|---------|
| API Key 泄露 | 立即轮换所有密钥，检查使用记录 |
| 成本异常 | 暂停服务，检查请求日志 |
| 速率滥用 | 启用更严格的速率限制，封禁 IP |
| 依赖漏洞 | 运行 `npm audit fix`，更新依赖 |

---

## 六、总结

### 优点

1. ✅ **API Key 管理优秀**: 环境变量管理、前端零暴露、Git 忽略配置完善
2. ✅ **无已知漏洞**: npm audit 结果干净
3. ✅ **代码质量良好**: 无危险函数使用，React 默认 XSS 防护
4. ✅ **错误处理完善**: 有错误边界和用户友好的错误提示

### 需改进

1. ⚠️ **输入验证**: 需添加长度限制和内容过滤
2. ⚠️ **速率限制**: 依赖已安装但未实现
3. ⚠️ **成本控制**: 缺少硬性上限

### 最终评级

**安全评分**: 7.5/10

项目核心安全架构扎实，API Key 管理符合最佳实践。建议在上线前完成 P0 级别的修复项。

---

*审查完成时间: 2026-03-13 20:13*
*审查人: 虾宝十号（龙虾帝国安全审计师）*
