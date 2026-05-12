import { handleSync } from "./handlers/sync-handler";
import { StorageService } from "./services/storage-service";
import type { Env } from "./types";

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // CORS 处理
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }

    try {
      // 路由处理
      if (path === "/sync" && request.method === "POST") {
        return await handleSync(request, env);
      }

      if (path === "/bookmarks" && request.method === "GET") {
        const userId = url.searchParams.get("user_id");
        const limit = parseInt(url.searchParams.get("limit") || "20");
        const offset = parseInt(url.searchParams.get("offset") || "0");

        if (!userId) {
          return new Response(JSON.stringify({ error: "user_id is required" }), {
            status: 400,
            headers: { "Content-Type": "application/json" },
          });
        }

        const storage = new StorageService(env.BOOKMARKS_BUCKET);
        const bookmarks = await storage.list(userId, limit, offset);

        return new Response(JSON.stringify(bookmarks), {
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        });
      }

      if (path.startsWith("/bookmarks/") && request.method === "GET") {
        const tweetId = path.split("/")[2];
        const userId = url.searchParams.get("user_id");

        if (!userId) {
          return new Response(JSON.stringify({ error: "user_id is required" }), {
            status: 400,
            headers: { "Content-Type": "application/json" },
          });
        }

        const storage = new StorageService(env.BOOKMARKS_BUCKET);
        const bookmark = await storage.get(tweetId, userId);

        if (!bookmark) {
          return new Response(JSON.stringify({ error: "Bookmark not found" }), {
            status: 404,
            headers: { "Content-Type": "application/json" },
          });
        }

        return new Response(JSON.stringify(bookmark), {
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        });
      }

      // 健康检查
      if (path === "/health") {
        return new Response(JSON.stringify({ status: "ok" }), {
          headers: { "Content-Type": "application/json" },
        });
      }

      return new Response("Not Found", { status: 404 });
    } catch (error) {
      console.error("Worker error:", error);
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
  },
};
