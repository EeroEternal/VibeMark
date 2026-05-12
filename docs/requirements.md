# VibeMark 需求文档

## 项目目标

从 x.com 获取书签内容，enrich 相关信息（回复、上下文），用 AI 生成总结，存储到 Cloudflare R2。

---

## 技术栈

| 组件 | 方案 |
|------|------|
| 运行环境 | Cloudflare Worker (TypeScript) |
| x.com API | 付费 API（已有 key） |
| AI 总结 | DeepSeek V4 Flash |
| 存储 | Cloudflare R2 |
| 数据库 | Cloudflare D1（可选，用于索引） |

---

## Phase 1 功能需求

### 1. 获取 x.com 书签

- 通过 x.com API 获取书签列表
- 支持全量同步和增量更新
- 存储书签基本信息

### 2. 获取帖子相关内容

- 获取书签帖子的详细内容
- 获取热门回复（前 10 条）
- 如果是线程，获取完整对话链

### 3. AI 总结

- 使用 DeepSeek V4 Flash 生成总结
- 总结格式：
  - 核心观点（2-3 句）
  - 关键要点（3-5 条）
  - 话题标签（3-5 个）

### 4. 数据存储

- 存储到 Cloudflare R2
- 数据结构：
  ```
  /bookmarks/
    /{user_id}/
      /{year}/{month}/
        {tweet_id}.json
  ```
- JSON 包含：原始数据 + 回复 + AI 总结

### 5. 后台任务

- 定时任务：每天自动同步新書签
- 手动触发：通过 API 端点触发同步
- 错误处理和重试机制

---

## 数据流

```
定时触发 / 手动触发
    ↓
x.com API (付费 key)
    ↓
获取书签列表
    ↓
逐条获取：帖子详情 + 回复 + 线程
    ↓
DeepSeek V4 Flash 生成总结
    ↓
组装完整数据
    ↓
存储到 R2 (JSON)
    ↓
（可选）索引到 D1
```

---

## API 设计

### 触发同步
```
POST /sync
Body: { "user_id": "xxx", "mode": "full" | "incremental" }
```

### 查询书签
```
GET /bookmarks?user_id=xxx&limit=20&offset=0
GET /bookmarks/{tweet_id}
```

---

## 待确认

1. **DeepSeek API key**：用户会提供
2. **x.com API key**：用户已有
3. **R2 bucket 名称**：需要创建或确认
4. **同步频率**：每天一次？还是实时？

---

## 下一步

1. ✅ 需求文档（当前）
2. 初始化 Cloudflare Worker 项目
3. 实现 x.com API 集成
4. 实现 DeepSeek 总结
5. 实现 R2 存储
6. 部署测试
