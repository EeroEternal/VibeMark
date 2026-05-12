// x.com API 相关类型
export interface TwitterBookmark {
  tweet_id: string;
  user_id: string;
  bookmarked_at: string;
}

export interface TweetData {
  id: string;
  text: string;
  author_id: string;
  created_at: string;
  conversation_id?: string;
  public_metrics?: {
    like_count: number;
    retweet_count: number;
    reply_count: number;
  };
  attachments?: {
    media_keys: string[];
  };
  in_reply_to_user_id?: string;
}

export interface TwitterUser {
  id: string;
  username: string;
  name: string;
}

// 存储到 R2 的完整数据结构
export interface BookmarkRecord {
  tweet_id: string;
  user_id: string;
  bookmarked_at: string;
  processed_at: string;
  original_data: {
    tweet: TweetData;
    author: TwitterUser;
    media?: any[];
  };
  replies: TweetData[];
  thread: TweetData[];
  summary: {
    core_idea: string;
    key_points: string[];
    tags: string[];
  } | null;
}

// DeepSeek API 类型
export interface DeepSeekMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface DeepSeekRequest {
  model: string;
  messages: DeepSeekMessage[];
  temperature?: number;
  max_tokens?: number;
}

export interface DeepSeekResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

// 环境变量类型
export interface Env {
  BOOKMARKS_BUCKET: R2Bucket;
  TWITTER_BEARER_TOKEN: string;
  DEEPSEEK_API_KEY: string;
  DEEPSEEK_API_URL: string;
}
