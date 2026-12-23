const MODEL = "@cf/google/gemma-4-26b-a4b-it";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff"
    }
  });
}

function extractReply(result) {
  const candidates = [
    result?.response,
    result?.output_text,
    result?.choices?.[0]?.message?.content,
    result?.choices?.[0]?.text,
    result?.result?.response,
    result?.result?.output_text,
    result?.result?.choices?.[0]?.message?.content
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
    if (Array.isArray(candidate)) {
      const text = candidate
        .map(part => typeof part === "string" ? part : part?.text || part?.content || "")
        .join("")
        .trim();
      if (text) return text;
    }
  }
  return "";
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/health") {
      return json({ ok: true, model: MODEL });
    }
    if (url.pathname !== "/api/chat" || request.method !== "POST") {
      if (url.pathname.startsWith("/api/")) return json({ error: "Not found" }, 404);
      return env.ASSETS.fetch(request);
    }

    if (!env.CHAT_PASSWORD) return json({ error: "Chat password is not configured." }, 503);
    const authorization = request.headers.get("authorization") || "";
    if (authorization !== `Bearer ${env.CHAT_PASSWORD}`) {
      return json({ error: "Incorrect password." }, 401);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid JSON request." }, 400);
    }
    if (!Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 30) {
      return json({ error: "Send between 1 and 30 messages." }, 400);
    }

    const messages = [];
    for (const item of body.messages) {
      if (!item || !["system", "user", "assistant"].includes(item.role) ||
          typeof item.content !== "string" || item.content.length > 12000) {
        return json({ error: "A message is invalid or too long." }, 400);
      }
      messages.push({ role: item.role, content: item.content });
    }

    try {
      const result = await env.AI.run(MODEL, {
        messages,
        max_tokens: 1024,
        temperature: 0.7,
        chat_template_kwargs: { enable_thinking: false }
      });
      const reply = extractReply(result);
      if (!reply) {
        console.error("Workers AI returned no text", JSON.stringify({
          keys: Object.keys(result || {}),
          choices: result?.choices?.length || 0,
          usage: result?.usage || null,
          finish_reason: result?.choices?.[0]?.finish_reason || null
        }));
        return json({ error: "Gemma returned no visible text. Please try again; if it repeats, the model response format needs further adjustment." }, 502);
      }
      return json({ reply });
    } catch (error) {
      console.error("Workers AI request failed", error?.message || "unknown error");
      return json({ error: "The model is temporarily unavailable or the free daily allowance has been reached." }, 503);
    }
  }
};
