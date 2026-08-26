import { DEFAULT_MODEL, env } from "./env";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface StreamCallbacks {
  onToken: (token: string) => void;
  onDone: (fullText: string, usage?: { prompt_tokens: number; completion_tokens: number }) => void;
  onError: (error: Error) => void;
}

/**
 * Stream a chat completion from OpenRouter.
 * Returns a cleanup function to abort the request.
 */
export async function streamChatCompletion(
  messages: ChatMessage[],
  callbacks: StreamCallbacks,
  model: string = DEFAULT_MODEL
): Promise<() => void> {
  let apiKey: string;
  try {
    apiKey = env.getOpenRouterApiKey();
  } catch (error) {
    callbacks.onError(new Error("Missing OPENROUTER_API_KEY"));
    return () => { };
  }

  const controller = new AbortController();

  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        "HTTP-Referer": "https://mathflow.app",
        "X-Title": "Mathflow Chat",
      },
      body: JSON.stringify({
        model,
        messages,
        stream: true,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorBody = await response.text();
      callbacks.onError(new Error(`OpenRouter API error ${response.status}: ${errorBody}`));
      return () => controller.abort();
    }

    const reader = response.body?.getReader();
    if (!reader) {
      callbacks.onError(new Error("No response body from OpenRouter"));
      return () => controller.abort();
    }

    const decoder = new TextDecoder();
    let fullText = "";
    let buffer = "";
    let usage: { prompt_tokens: number; completion_tokens: number } | undefined;

    const processStream = async () => {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed === ":" || !trimmed.startsWith("data: ")) continue;

            const data = trimmed.slice(6);
            if (data === "[DONE]") {
              callbacks.onDone(fullText, usage);
              return;
            }

            try {
              const parsed = JSON.parse(data);
              const delta = parsed.choices?.[0]?.delta?.content;
              if (delta) {
                fullText += delta;
                callbacks.onToken(delta);
              }
              // Capture usage from final chunk
              if (parsed.usage) {
                usage = {
                  prompt_tokens: parsed.usage.prompt_tokens,
                  completion_tokens: parsed.usage.completion_tokens,
                };
              }
            } catch {
              // Skip malformed JSON chunks
            }
          }
        }
        // Stream ended without [DONE] — still complete
        callbacks.onDone(fullText, usage);
      } catch (err: any) {
        if (err.name !== "AbortError") {
          callbacks.onError(err);
        }
      }
    };

    void processStream();
  } catch (err: any) {
    callbacks.onError(err);
  }

  return () => controller.abort();
}

/**
 * Generate a short title for a conversation (non-streaming).
 */
export async function generateTitle(firstMessage: string): Promise<string> {
  let apiKey: string;
  try {
    apiKey = env.getOpenRouterApiKey();
  } catch {
    return "New Chat";
  }

  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://mathflow.app",
        "X-Title": "Mathflow Chat",
      },
      body: JSON.stringify({
        model: env.getOpenRouterModel(),
        messages: [
          {
            role: "system",
            content: "Generate a very short title (3-6 words) for a conversation that starts with this message. Return ONLY the title, no quotes or punctuation.",
          },
          { role: "user", content: firstMessage },
        ],
        max_tokens: 20,
      }),
    });

    if (!response.ok) return "New Chat";

    const data = await response.json();
    const title = data.choices?.[0]?.message?.content?.trim();
    return title || "New Chat";
  } catch {
    return "New Chat";
  }
}
