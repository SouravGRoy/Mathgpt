import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "../../lib/supabase";
import { generateTitle } from "../../lib/openrouter";
import {
  handleRouteError,
  methodNotAllowed,
  requireBodyObject,
  requireString,
  requireUuid,
} from "../../lib/request";

/**
 * POST /api/generate-title
 * Generate a short title for a conversation based on the first message.
 * Body: { conversation_id: string, user_ip: string }
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  try {
    if (req.method !== "POST") {
      return methodNotAllowed(res, ["POST", "OPTIONS"]);
    }

    const body = requireBodyObject(req.body);
    const conversationId = requireUuid(
      requireString(body.conversation_id, "conversation_id", { maxLength: 64 }),
      "conversation_id"
    );
    const userIp = requireString(body.user_ip, "user_ip", { maxLength: 128 });

    // Fetch conversation
    const { data: conversation, error: fetchError } = await supabase
      .from("conversations")
      .select("messages")
      .eq("id", conversationId)
      .eq("user_ip", userIp)
      .single();

    if (fetchError || !conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }

    const messages = conversation.messages as Array<{
      role: string;
      content: string;
    }>;
    const firstUserMessage = messages.find((m) => m.role === "user")?.content;

    if (!firstUserMessage) {
      return res.status(400).json({ error: "No user message found" });
    }

    const title = await generateTitle(firstUserMessage);

    // Update conversation title
    await supabase
      .from("conversations")
      .update({ title })
      .eq("id", conversationId)
      .eq("user_ip", userIp);

    return res.status(200).json({ title });
  } catch (error) {
    return handleRouteError(res, error, "Failed to generate title");
  }
}
