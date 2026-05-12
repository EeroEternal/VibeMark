import type { TweetData, TwitterUser, Env } from "../types";

const TWITTER_API_BASE = "https://api.twitter.com/2";

export class TwitterService {
  private bearerToken: string;

  constructor(bearerToken: string) {
    this.bearerToken = bearerToken;
  }

  private async fetchAPI(endpoint: string, params: Record<string, string>): Promise<any> {
    const url = new URL(`${TWITTER_API_BASE}${endpoint}`);
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });

    const response = await fetch(url.toString(), {
      headers: {
        "Authorization": `Bearer ${this.bearerToken}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Twitter API error: ${response.status} ${error}`);
    }

    return response.json();
  }

  // 获取用户的书签列表
  async getBookmarks(userId: string, maxResults: number = 100): Promise<string[]> {
    const data = await this.fetchAPI(`/users/${userId}/bookmarks`, {
      max_results: Math.min(maxResults, 100).toString(),
      "tweet.fields": "created_at,author_id,public_metrics,attachments",
      expansions: "author_id",
    });

    return data.data?.map((tweet: any) => tweet.id) || [];
  }

  // 获取推文详情
  async getTweet(tweetId: string): Promise<{ tweet: TweetData; author: TwitterUser }> {
    const data = await this.fetchAPI(`/tweets/${tweetId}`, {
      "tweet.fields": "created_at,author_id,public_metrics,attachments,conversation_id",
      expansions: "author_id",
      "user.fields": "username,name",
    });

    const tweet = data.data;
    const author = data.includes?.users?.[0];

    if (!author) {
      throw new Error(`Author not found for tweet ${tweetId}`);
    }

    return { tweet, author };
  }

  // 获取推文的回复
  async getReplies(tweetId: string, maxResults: number = 10): Promise<TweetData[]> {
    const data = await this.fetchAPI("/tweets/search/recent", {
      query: `conversation_id:${tweetId}`,
      max_results: Math.min(maxResults, 100).toString(),
      "tweet.fields": "created_at,author_id,public_metrics",
      expansions: "author_id",
      sort_order: "relevancy",
    });

    return data.data || [];
  }

  // 获取完整的对话线程
  async getThread(conversationId: string): Promise<TweetData[]> {
    const data = await this.fetchAPI("/tweets/search/recent", {
      query: `conversation_id:${conversationId}`,
      max_results: "100",
      "tweet.fields": "created_at,author_id,public_metrics,in_reply_to_user_id",
      expansions: "author_id",
    });

    return data.data || [];
  }
}
