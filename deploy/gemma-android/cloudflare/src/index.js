const MODEL = "@cf/google/gemma-4-26b-a4b-it";
const IMAGE_MODEL = "@cf/black-forest-labs/flux-1-schnell";
const REFERENCE_IMAGE_MODEL = "@cf/black-forest-labs/flux-2-klein-9b";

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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/health") return json({ ok: true, model: MODEL, imageModel: IMAGE_MODEL, referenceImageModel: REFERENCE_IMAGE_MODEL });
    if (url.pathname.startsWith("/api/") && request.method !== "POST") return json({ error: "Method not allowed" }, 405);
    if (url.pathname !== "/api/chat" && url.pathname !== "/api/generate") {
      if (url.pathname.startsWith("/api/")) return json({ error: "Not found" }, 404);
      return env.ASSETS.fetch(request);
    }


    let body;
    try { body = await request.json(); }
    catch { return json({ error: "Invalid JSON request." }, 400); }

    if (url.pathname === "/api/generate") {
      const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
      if (!prompt || prompt.length > 2048) return json({ error: "Enter an image description (maximum 2,048 characters)." }, 400);
      const referenceImages = body.referenceImages === undefined ? [] : body.referenceImages;
      if (!Array.isArray(referenceImages) || referenceImages.length > 4) {
        return json({ error: "Provide no more than four character reference images." }, 400);
      }
      const decodedReferences = [];
      for (const reference of referenceImages) {
        if (typeof reference !== "string" || reference.length > 2800000) {
          return json({ error: "A character reference image is invalid or too large. Please re-add it." }, 400);
        }
        const match = reference.match(/^data:(image\\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/);
        if (!match) return json({ error: "Character references must be JPEG, PNG or WebP images." }, 400);
        try {
          const binary = atob(match[2]);
          if (binary.length > 2 * 1024 * 1024) return json({ error: "Each character reference must be smaller than 2 MB." }, 400);
          const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
          decodedReferences.push({ mime: match[1], bytes });
        } catch {
          return json({ error: "A character reference image could not be decoded." }, 400);
        }
      }
      try {
        let result;
        if (decodedReferences.length) {
          const form = new FormData();
          form.set("prompt", prompt);
          form.set("width", "1024");
          form.set("height", "1024");
          decodedReferences.forEach((reference, index) => {
            form.set("input_image_" + index, new Blob([reference.bytes], { type: reference.mime }), "character-reference-" + index);
          });
          const multipart = new Response(form);
          result = await env.AI.run(REFERENCE_IMAGE_MODEL, {
            multipart: { body: multipart.body, contentType: multipart.headers.get("content-type") }
          });
        } else {
          result = await env.AI.run(IMAGE_MODEL, { prompt, steps: 4 });
        }
        if (!result?.image || typeof result.image !== "string") {
          console.error("Image model returned no image", JSON.stringify({ keys: Object.keys(result || {}), usedReferences: decodedReferences.length }));
          return json({ error: "The image model did not return an image. Please try again." }, 502);
        }
        return json({ image: `data:image/jpeg;base64,${result.image}`, prompt, usedReferenceImages: decodedReferences.length });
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
