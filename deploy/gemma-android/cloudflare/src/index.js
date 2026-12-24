const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";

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
      const text = candidate.map(part => typeof part === "string" ? part : part?.text || part?.content || "").join("").trim();
      if (text) return text;
    }
  }
  return "";
}

function authorized(request, env) {
  return !!env.CHAT_PASSWORD && request.headers.get("authorization") === `Bearer ${env.CHAT_PASSWORD}`;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/health") return json({ ok: true, model: MODEL, imageModel: IMAGE_MODEL });
    if (url.pathname === "/api/auth") {
      if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
      if (!env.CHAT_PASSWORD) return json({ error: "Chat password is not configured on this Worker." }, 503);
      if (!authorized(request, env)) return json({ error: "That password does not match this Gemma Stories server. Check the password and try again." }, 401);
      return json({ ok: true });
    }
    if (url.pathname.startsWith("/api/") && request.method !== "POST") return json({ error: "Method not allowed" }, 405);
    if (url.pathname !== "/api/chat" && url.pathname !== "/api/generate") {
      if (url.pathname.startsWith("/api/")) return json({ error: "Not found" }, 404);
      return env.ASSETS.fetch(request);
    }

    if (!env.CHAT_PASSWORD) return json({ error: "Chat password is not configured." }, 503);
    if (!authorized(request, env)) return json({ error: "Incorrect password." }, 401);

    let body;
    try { body = await request.json(); }
    catch { return json({ error: "Invalid JSON request." }, 400); }

    if (url.pathname === "/api/generate") {
      const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
      if (!prompt || prompt.length > 2048) return json({ error: "Enter an image description (maximum 2,048 characters)." }, 400);
      try {
        const result = await env.AI.run(IMAGE_MODEL, { prompt, steps: 4 });
        if (!result?.image || typeof result.image !== "string") {
          console.error("Image model returned no image", JSON.stringify({ keys: Object.keys(result || {}) }));
          return json({ error: "The image model did not return an image. Please try again." }, 502);
        }
        return json({ image: `data:image/jpeg;base64,${result.image}`, prompt });
      } catch (error) {
        console.error("Image generation failed", error?.message || "unknown error");
        return json({ error: "Image generation is temporarily unavailable or the Cloudflare AI allowance has been reached." }, 503);
      }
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

    const requested = body.generation && typeof body.generation === "object" ? body.generation : {};
    const temperature = Number.isFinite(Number(requested.temperature)) ? Math.min(1.2, Math.max(0.1, Number(requested.temperature))) : 0.7;
    const maxTokens = Number.isFinite(Number(requested.maxTokens)) ? Math.round(Math.min(2048, Math.max(256, Number(requested.maxTokens)))) : 1024;

    try {
      const result = await env.AI.run(MODEL, {
        messages,
        max_tokens: maxTokens,
        temperature,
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
        return json({ error: "Gemma returned no visible text. Please try again." }, 502);
      }
      return json({ reply });
    } catch (error) {
      console.error("Workers AI chat request failed", error?.message || "unknown error");
      return json({ error: "The model is temporarily unavailable or the free daily allowance has been reached." }, 503);
    }
  }
};
