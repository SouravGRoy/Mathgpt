import type { NextApiRequest, NextApiResponse } from "next";
import { supabase, type Message } from "../../lib/supabase";
import { generateTitle, streamChatCompletion } from "../../lib/openrouter";
import { notifyUser } from "../../lib/push";
import { env } from "../../lib/env";
import {
  handleRouteError,
  methodNotAllowed,
  requireBodyObject,
  requireString,
  requireUuid,
} from "../../lib/request";
import { closeSse, initializeSse, writeSseEvent } from "../../lib/sse";

// Disable body size limit and response buffering for SSE
export const config = {
  api: {
    responseLimit: false,
  },
};

interface ChatRequestBody {
  conversation_id: string;
  message: string;
  user_ip: string;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), timeoutMs);

    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch(() => {
        clearTimeout(timer);
        resolve(null);
      });
  });
}

async function persistConversationTitle(
  conversationId: string,
  userIp: string,
  sourceMessage: string
): Promise<string | null> {
  const title = await generateTitle(sourceMessage);
  if (!title || title === "New Chat") {
    return null;
  }

  await supabase
    .from("conversations")
    .update({ title })
    .eq("id", conversationId)
    .eq("user_ip", userIp);

  return title;
}

function parseRequestBody(body: unknown): ChatRequestBody {
  const payload = requireBodyObject(body);
  return {
    conversation_id: requireUuid(
      requireString(payload.conversation_id, "conversation_id", { maxLength: 64 }),
      "conversation_id"
    ),
    message: requireString(payload.message, "message", {
      maxLength: 8000,
    }),
    user_ip: requireString(payload.user_ip, "user_ip", {
      maxLength: 128,
    }),
  };
}

/**
 * POST /api/chat
 * Stream a chat completion via SSE.
 *
 * Body: { conversation_id: string, message: string, user_ip: string }
 *
 * SSE Events:
 * - data: {"type":"token","content":"..."} — streamed token
 * - data: {"type":"done","content":"...full text..."} — completion done
 * - data: {"type":"error","content":"..."} — error occurred
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return methodNotAllowed(res, ["POST", "OPTIONS"]);
  }

  let body: ChatRequestBody;
  try {
    body = parseRequestBody(req.body);
  } catch (error) {
    return handleRouteError(res, error, "Invalid chat request");
  }

  const { conversation_id, message, user_ip } = body;

  // 1) Fetch existing conversation and enforce ownership
  const { data: conversation, error: fetchError } = await supabase
    .from("conversations")
    .select("id, user_ip, messages")
    .eq("id", conversation_id)
    .eq("user_ip", user_ip)
    .single();

  if (fetchError || !conversation) {
    return res.status(404).json({ error: "Conversation not found" });
  }

  const existingMessages: Message[] = Array.isArray(conversation.messages)
    ? (conversation.messages as Message[])
    : [];

  // 2) Append user message and set processing status
  const updatedMessages: Message[] = [
    ...existingMessages,
    { role: "user", content: message },
  ];

  const { error: updateConversationError } = await supabase
    .from("conversations")
    .update({
      messages: updatedMessages,
      status: "processing",
    })
    .eq("id", conversation_id)
    .eq("user_ip", user_ip);

  if (updateConversationError) {
    console.error("Failed to mark conversation as processing", updateConversationError);
    return res.status(500).json({ error: "Failed to update conversation" });
  }

  // 3) Create transaction record
  const model = env.getOpenRouterModel();
  const { data: transaction, error: transactionInsertError } = await supabase
    .from("transactions")
    .insert({
      user_ip,
      conversation_id,
      input: message,
      model,
      status: "pending",
    })
    .select("id")
    .single();

  if (transactionInsertError) {
    console.error("Failed to create transaction", transactionInsertError);
  }

  // 4) Set up SSE headers
  initializeSse(res);

  // 5) Prepare messages for OpenRouter (with system prompt)
  const systemMessage: Message = {
    role: "system",
    content:
      "You are Mathflow, a helpful and knowledgeable AI assistant. Provide clear, concise, and accurate answers. You are particularly skilled at mathematics, science, and programming, but can help with any topic.",
  };

  const messagesForLLM: Message[] = [systemMessage, ...updatedMessages];

  const shouldGenerateTitle = existingMessages.length === 0;
  const titlePromise = shouldGenerateTitle
    ? persistConversationTitle(conversation_id, user_ip, message)
    : Promise.resolve<string | null>(null);

  // Update transaction to streaming
  if (transaction) {
    await supabase
      .from("transactions")
      .update({ status: "streaming" })
      .eq("id", transaction.id);
  }

  // 6) Stream completion
  let clientDisconnected = false;
  let streamAbort: (() => void) | null = null;

  req.on("close", () => {
    clientDisconnected = true;
  });

  try {
    streamAbort = await streamChatCompletion(messagesForLLM, {
      onToken: (token: string) => {
        if (!clientDisconnected) {
          writeSseEvent(res, { type: "token", content: token });
        }
      },
      onDone: async (fullText: string, usage) => {
        // 7) Save assistant message to conversation
        const finalMessages: Message[] = [
          ...updatedMessages,
          { role: "assistant", content: fullText },
        ];

        await supabase
          .from("conversations")
          .update({
            messages: finalMessages,
            status: "completed",
          })
          .eq("id", conversation_id)
          .eq("user_ip", user_ip);

        // 8) Update transaction
        if (transaction) {
          await supabase
            .from("transactions")
            .update({
              output: fullText,
              status: "completed",
              input_tokens: usage?.prompt_tokens || null,
              output_tokens: usage?.completion_tokens || null,
              completed_at: new Date().toISOString(),
            })
            .eq("id", transaction.id);
        }

        // 9) Try to send title quickly without blocking completion for long.
        const quickTitle = await withTimeout(titlePromise, 1200);
        if (quickTitle && !clientDisconnected) {
          writeSseEvent(res, { type: "title", content: quickTitle });
        }

        if (!clientDisconnected) {
          writeSseEvent(res, { type: "done", content: fullText });
          closeSse(res);
        }

        // 10) Send push notification (fire and forget)
        const preview =
          fullText.substring(0, 100) + (fullText.length > 100 ? "..." : "");
        notifyUser(user_ip, "Chat Completed", preview, {
          conversation_id,
        }).catch((error) => {
          console.error("Push notify failed", error);
        });
      },
      onError: async (error: Error) => {
        console.error("Stream error:", error);

        // Update conversation and transaction status
        await supabase
          .from("conversations")
          .update({ status: "error" })
          .eq("id", conversation_id)
          .eq("user_ip", user_ip);

        if (transaction) {
          await supabase
            .from("transactions")
            .update({
              status: "error",
              error: error.message,
              completed_at: new Date().toISOString(),
            })
            .eq("id", transaction.id);
        }

        if (!clientDisconnected) {
          writeSseEvent(res, { type: "error", content: error.message });
          closeSse(res);
        }
      },
    }, model);
  } catch (error) {
    console.error("Chat handler error:", error);

    if (transaction) {
      await supabase
        .from("transactions")
        .update({
          status: "error",
          error: "Internal server error",
          completed_at: new Date().toISOString(),
        })
        .eq("id", transaction.id);
    }

    await supabase
      .from("conversations")
      .update({ status: "error" })
      .eq("id", conversation_id)
      .eq("user_ip", user_ip);

    if (!clientDisconnected) {
      writeSseEvent(res, { type: "error", content: "Internal server error" });
      closeSse(res);
    }
  }

  req.on("aborted", () => {
    if (streamAbort) {
      // Keep background processing available by not aborting normal socket closes.
      // This only handles explicit aborted requests from infrastructure.
      streamAbort();
    }
  });
}
