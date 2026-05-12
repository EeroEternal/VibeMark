# VibeMark

vibe marketing - 从 x.com 书签中提取知识，用 AI 生成总结，存储到 Cloudflare R2

## 功能

- 获取 x.com 书签内容
- 获取帖子回复和上下文
- 使用 DeepSeek AI 生成结构化总结
- 存储到 Cloudflare R2
- 提供 API 查询接口

## 技术栈

- **运行时**: Cloudflare Worker (TypeScript)
- **存储**: Cloudflare R2
- **AI**: DeepSeek V4 Flash
- **数据源**: x.com API

## 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制 `.dev.vars.example` 为 `.dev.vars` 并填写：

```
TWITTER_BEARER_TOKEN=your_twitter_token
DEEPSEEK_API_KEY=your_deepseek_key
```

### 3. 配置 Cloudflare R2

在 `wrangler.toml` 中配置 R2 bucket 名称，然后创建 bucket：

```bash
npx wrangler r2 bucket create vibemark-bookmarks
```

### 4. 本地开发

```bash
npm run dev
```

### 5. 部署

```bash
npm run deploy
```

## API 接口

### 同步书签

```
POST /sync
Content-Type: application/json

{
  "user_id": "your_twitter_user_id",
  "mode": "full" | "incremental"
}
```

### 获取书签列表

```
GET /bookmarks?user_id=xxx&limit=20&offset=0
```

### 获取单个书签

```
GET /bookmarks/{tweet_id}?user_id=xxx
```

### 健康检查

```
GET /health
```

## 项目结构

```
src/
├── handlers/       # API 路由处理
├── services/       # 业务逻辑
│   ├── twitter-service.ts   # x.com API
│   ├── ai-service.ts        # DeepSeek AI
│   └── storage-service.ts   # R2 存储
├── utils/          # 工具函数
├── types.ts        # TypeScript 类型定义
└── worker.ts       # 主入口
```

## 待办

- [ ] 实现错误处理和重试机制
- [ ] 添加单元测试
- [ ] 支持定时自动同步（Cron Trigger）
- [ ] 添加前端展示页面
- [ ] 支持更多 AI 模型
