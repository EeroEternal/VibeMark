import { TwitterService } from "../services/twitter-service";
import { AIService } from "../services/ai-service";
import { StorageService } from "../services/storage-service";
import type { BookmarkRecord, Env } from "../types";

export async function handleSync(request: Request, env: Env): Promise<Response> {
  try {
    const body = await request.json() as { user_id: string; mode?: "full" | "incremental" };
    const { user_id, mode = "incremental" } = body;

    if (!user_id) {
      return new Response(JSON.stringify({ error: "user_id is required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const twitterService = new TwitterService(env.TWITTER_BEARER_TOKEN);
    const aiService = new AIService(env.DEEPSEEK_API_KEY, env.DEEPSEEK_API_URL);
    const storageService = new StorageService(env.BOOKMARKS_BUCKET);

    // 获取书签列表
    console.log(`Starting ${mode} sync for user ${user_id}`);
    const bookmarkIds = await twitterService.getBookmarks(user_id);
    console.log(`Found ${bookmarkIds.length} bookmarks`);

    const results = {
      total: bookmarkIds.length,
      processed: 0,
      skipped: 0,
      failed: 0,
      errors: [] as string[],
    };

    // 处理每个书签
    for (const tweetId of bookmarkIds) {
      try {
        // 增量模式：跳过已存在的
        if (mode === "incremental" && await storageService.exists(tweetId, user_id)) {
          console.log(`Skipping existing bookmark ${tweetId}`);
          results.skipped++;
          continue;
        }

        // 获取推文详情
        const { tweet, author } = await twitterService.getTweet(tweetId);

        // 获取回复
        const replies = await twitterService.getReplies(tweetId, 10);
        const replyTexts = replies.map(r => r.text);

        // 获取线程（如果有 conversation_id）
        let thread: any[] = [];
        if (tweet.conversation_id && tweet.conversation_id !== tweetId) {
          thread = await twitterService.getThread(tweet.conversation_id);
        }

        // AI 总结
        const summary = await aiService.generateSummary(tweet.text, replyTexts);

        // 构建完整记录
        const record: BookmarkRecord = {
          tweet_id: tweetId,
          user_id,
          bookmarked_at: new Date().toISOString(), // 实际应从 API 获取
          processed_at: new Date().toISOString(),
          original_data: {
            tweet,
            author,
          },
          replies,
          thread,
          summary,
        };

        // 保存到 R2
        await storageService.save(record);
        results.processed++;
        console.log(`Processed bookmark ${tweetId}`);
      } catch (error) {
        results.failed++;
        const errorMsg = `Failed to process ${tweetId}: ${error instanceof Error ? error.message : String(error)}`;
        results.errors.push(errorMsg);
        console.error(errorMsg);
      }
    }

    return new Response(JSON.stringify(results), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Sync handler error:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Internal server error",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
