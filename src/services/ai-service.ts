import type { DeepSeekRequest, DeepSeekResponse, Env } from "../types";

export class AIService {
  private apiKey: string;
  private apiUrl: string;

  constructor(apiKey: string, apiUrl: string) {
    this.apiKey = apiKey;
    this.apiUrl = apiUrl;
  }

  async generateSummary(tweetText: string, replies: string[] = []): Promise<{
    core_idea: string;
    key_points: string[];
    tags: string[];
  }> {
    const repliesText = replies.length > 0
      ? `\n\n热门回复：\n${replies.slice(0, 5).map((r, i) => `${i + 1}. ${r}`).join("\n")}`
      : "";

    const prompt = `请分析以下推文内容，生成结构化总结：

推文内容：
${tweetText}${repliesText}

请按以下 JSON 格式返回（不要包含 markdown 代码块标记）：
{
  "core_idea": "用2-3句话概括核心观点",
  "key_points": ["要点1", "要点2", "要点3"],
  "tags": ["标签1", "标签2", "标签3"]
}`;

    const requestBody: DeepSeekRequest = {
      model: "deepseek-v3", // 或 deepseek-v4-flash 根据实际可用模型调整
      messages: [
        {
          role: "system",
          content: "你是一个专业的内容总结助手，擅长提取关键信息并生成结构化总结。请始终返回有效的 JSON 格式。",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.3,
      max_tokens: 1000,
    };

    const response = await fetch(this.apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`DeepSeek API error: ${response.status} ${error}`);
    }

    const data: DeepSeekResponse = await response.json();
    const content = data.choices[0]?.message?.content;

    if (!content) {
      throw new Error("Empty response from DeepSeek API");
    }

    try {
      // 尝试解析 JSON（处理可能包含的 markdown 代码块）
      const jsonStr = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      return JSON.parse(jsonStr);
    } catch (e) {
      throw new Error(`Failed to parse DeepSeek response: ${content}`);
    }
  }
}
