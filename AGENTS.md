# AI Agent 协作规则

## 项目规范

### 技术栈与架构

- **运行时**：Cloudflare Worker (TypeScript)
- **存储**：Cloudflare R2 (S3 兼容)
- **AI 服务**：DeepSeek V4 Flash API
- **数据源**：x.com API (付费版)

### 代码组织

- **严禁在根目录放置临时或测试脚本**。
- 所有测试脚本应放在 `tests/` 目录下。
- 根目录应保持整洁，仅包含项目配置文件及必要的说明文档。

### 文件命名与结构

- 使用清晰的目录结构：
  - `src/` - 主代码
    - `handlers/` - API 路由处理
    - `services/` - 业务逻辑（x.com、DeepSeek、R2）
    - `utils/` - 工具函数
  - `tests/` - 测试文件
  - `docs/` - 文档
- 文件名使用 kebab-case（如 `bookmark-service.ts`）

---

## API 集成规范

### x.com API

- 所有 x.com API 调用应在 `services/twitter-service.ts` 中封装
- 处理速率限制：实现指数退避重试
- 错误隔离：单个书签失败不应中断整个同步任务
- 记录 API 使用情况（用于成本监控）

### DeepSeek API

- API 调用封装在 `services/ai-service.ts`
- 总结提示词（prompt）应可配置，便于调优
- 实现 token 计数和成本控制
- 失败重试机制（最多 3 次）

### Cloudflare R2

- R2 操作封装在 `services/storage-service.ts`
- 使用合适的 JSON 结构存储数据
- 实现去重逻辑（基于 tweet_id）
- 批量写入优化（避免频繁 I/O）

---

## 数据处理规范

### 书签数据格式

存储到 R2 的 JSON 结构：
```json
{
  "tweet_id": "string",
  "user_id": "string",
  "bookmarked_at": "ISO 8601",
  "original_data": {
    /* x.com API 原始返回 */
  },
  "replies": [],
  "thread": [],
  "summary": {
    "core_idea": "string",
    "key_points": [],
    "tags": []
  },
  "processed_at": "ISO 8601"
}
```

### 错误处理

- 记录失败的书签 ID 和错误原因
- 提供重试接口
- 不抛出未捕获的异常

---

## 部署纪律

### Cloudflare Worker 部署

- 使用 Wrangler CLI 部署
- 部署前运行类型检查和测试
- 环境变量通过 `wrangler.toml` 或 Cloudflare Dashboard 管理
- **严禁将 API Key 提交到代码仓库**

### 监控

- 部署后验证 Worker 健康状况
- 监控 R2 存储使用量
- 记录 API 调用次数和成本

---

## 安全规范

### API Key 管理

- 所有敏感信息存储在 Cloudflare Secrets
- 本地开发使用 `.dev.vars` 文件（已加入 `.gitignore`）
- 不要在日志中输出 API Key

### 数据隐私

- 用户数据隔离（基于 user_id）
- 定期审查存储的数据
- 遵守 x.com 开发者协议

---

## 开发流程

### 添加新功能

1. 在 `docs/requirements.md` 中记录需求
2. 在对应 `services/` 下实现业务逻辑
3. 在 `tests/` 下编写单元测试
4. 更新 API 路由（如需要）
5. 本地测试 → 部署到 staging → 生产

### 调试

- 使用 `wrangler dev` 本地开发
- 查看 Cloudflare Dashboard 的 Workers 日志
- R2 文件可通过 Cloudflare Dashboard 或 `wrangler r2` 命令查看
