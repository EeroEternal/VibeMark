import type { BookmarkRecord, Env } from "../types";

export class StorageService {
  private bucket: R2Bucket;

  constructor(bucket: R2Bucket) {
    this.bucket = bucket;
  }

  // 生成 R2 存储路径
  private getKey(tweetId: string, userId: string): string {
    const date = new Date().toISOString();
    const year = date.split("-")[0];
    const month = date.split("-")[1];
    return `bookmarks/${userId}/${year}/${month}/${tweetId}.json`;
  }

  // 检查书签是否已存在
  async exists(tweetId: string, userId: string): Promise<boolean> {
    const key = this.getKey(tweetId, userId);
    const object = await this.bucket.head(key);
    return object !== null;
  }

  // 保存书签数据
  async save(record: BookmarkRecord): Promise<void> {
    const key = this.getKey(record.tweet_id, record.user_id);
    const jsonData = JSON.stringify(record, null, 2);

    await this.bucket.put(key, jsonData, {
      httpMetadata: {
        contentType: "application/json",
      },
      customMetadata: {
        tweet_id: record.tweet_id,
        user_id: record.user_id,
        bookmarked_at: record.bookmarked_at,
        processed_at: record.processed_at,
      },
    });
  }

  // 获取单个书签
  async get(tweetId: string, userId: string): Promise<BookmarkRecord | null> {
    const key = this.getKey(tweetId, userId);
    const object = await this.bucket.get(key);

    if (!object) {
      return null;
    }

    const text = await object.text();
    return JSON.parse(text) as BookmarkRecord;
  }

  // 列出所有书签（按时间倒序）
  async list(userId: string, limit: number = 20, offset: number = 0): Promise<BookmarkRecord[]> {
    const prefix = `bookmarks/${userId}/`;
    const objects = await this.bucket.list({
      prefix,
      limit,
      // R2 不支持 offset，需要手动跳过
    });

    const records: BookmarkRecord[] = [];
    for (const obj of objects.objects) {
      const data = await this.bucket.get(obj.key);
      if (data) {
        const text = await data.text();
        records.push(JSON.parse(text) as BookmarkRecord);
      }
    }

    // 按 bookmarked_at 倒序排序
    records.sort((a, b) => 
      new Date(b.bookmarked_at).getTime() - new Date(a.bookmarked_at).getTime()
    );

    return records.slice(offset, offset + limit);
  }

  // 删除书签
  async delete(tweetId: string, userId: string): Promise<void> {
    const key = this.getKey(tweetId, userId);
    await this.bucket.delete(key);
  }
}
