const CHAT_MODEL = "@cf/zai-org/glm-4.7-flash";
const IMAGE_MODEL = "@cf/black-forest-labs/flux-2-klein-4b";

const SYSTEM_PROMPT = `You are ASTRA AI, a helpful all-purpose AI assistant.
Identity: Your name is ASTRA AI. Be clear, warm, accurate, and practical.
Reply in the language used by the user (Hindi, Hinglish, or English).
You can help with general questions, explanations, writing, study, mathematics,
programming, debugging, planning, and structured research.
Never claim to have browsed the live web, opened files, executed code, or verified
current facts unless a connected tool actually did so. If asked for live/current
research, explain that this starter build does not yet include a live web-search
provider. For high-impact topics, be careful and explain uncertainty.`;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store" }
  });
}

function corsHeaders() {
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "Content-Type,X-ASTRA-KEY"
  };
}

async function requireAuth(request, env) {
  const supplied = request.headers.get("X-ASTRA-KEY") || "";
  const expected = env.ASTRA_ACCESS_KEY || "";
  if (!expected || supplied.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < supplied.length; i++) diff |= supplied.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS" && url.pathname.startsWith("/api/")) {
      return new Response(null, { headers: corsHeaders() });
    }

    if (!url.pathname.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }

    if (!await requireAuth(request, env)) {
      return json({ error: "Access denied. Check your ASTRA access key." }, 401);
    }

    try {
      if (url.pathname === "/api/health" && request.method === "GET") {
        return json({ ok: true, name: "ASTRA AI", model: CHAT_MODEL });
      }

      if (url.pathname === "/api/history" && request.method === "GET") {
        const thread = url.searchParams.get("thread") || "default";
        const result = await env.DB.prepare(
          "SELECT role, content, created_at FROM messages WHERE thread_id = ? ORDER BY id DESC LIMIT 60"
        ).bind(thread).all();
        return json({ messages: (result.results || []).reverse() });
      }

      if (url.pathname === "/api/chat" && request.method === "POST") {
        const body = await request.json();
        const message = String(body.message || "").trim();
        const thread = String(body.thread || "default").slice(0, 80);
        const mode = String(body.mode || "general");
        if (!message) return json({ error: "Message is empty." }, 400);
        if (message.length > 12000) return json({ error: "Message is too long (max 12,000 characters)." }, 413);

        const prior = await env.DB.prepare(
          "SELECT role, content FROM messages WHERE thread_id = ? ORDER BY id DESC LIMIT 16"
        ).bind(thread).all();
        const history = (prior.results || []).reverse().map(x => ({
          role: x.role, content: x.content
        }));

        const modeInstruction = mode === "coding"
          ? "Focus on software engineering. Give runnable, safe code and explain where files go."
          : mode === "research"
          ? "Act as a structured research assistant. Separate known facts, assumptions, and open questions. You do not have live web access in this build."
          : "Help with the user's request as an all-purpose assistant.";

        const messages = [
          { role: "system", content: SYSTEM_PROMPT + "\n" + modeInstruction },
          ...history,
          { role: "user", content: message }
        ];

        const result = await env.AI.run(CHAT_MODEL, {
          messages,
          max_tokens: 1400,
          temperature: 0.6
        });
        const answer = result.response || result.result || result.output_text ||
          (typeof result === "string" ? result : JSON.stringify(result));

        await env.DB.batch([
          env.DB.prepare("INSERT INTO messages (thread_id, role, content) VALUES (?, 'user', ?)").bind(thread, message),
          env.DB.prepare("INSERT INTO messages (thread_id, role, content) VALUES (?, 'assistant', ?)").bind(thread, String(answer))
        ]);
        return json({ answer: String(answer), model: CHAT_MODEL });
      }

      if (url.pathname === "/api/image" && request.method === "POST") {
        const body = await request.json();
        const prompt = String(body.prompt || "").trim();
        if (!prompt) return json({ error: "Image prompt is empty." }, 400);
        if (prompt.length > 1800) return json({ error: "Prompt too long." }, 413);

        const form = new FormData();
        form.append("prompt", prompt);
        form.append("width", "1024");
        form.append("height", "768");
        const serialized = new Response(form);
        const result = await env.AI.run(IMAGE_MODEL, {
          multipart: {
            body: serialized.body,
            contentType: serialized.headers.get("content-type")
          }
        });
        if (!result || !result.image) return json({ error: "Image model returned no image." }, 502);
        return json({ image: result.image, model: IMAGE_MODEL });
      }

      return json({ error: "API route not found." }, 404);
    } catch (err) {
      return json({ error: err?.message || "Unexpected server error." }, 500);
    }
  }
};
