import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "../../../lib/supabase";
import {
  handleRouteError,
  methodNotAllowed,
  requireBodyObject,
  requireQueryString,
  requireString,
} from "../../../lib/request";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  try {
    if (req.method === "GET") {
      return await handleGet(req, res);
    }

    if (req.method === "POST") {
      return await handlePost(req, res);
    }

    return methodNotAllowed(res, ["GET", "POST", "OPTIONS"]);
  } catch (error) {
    return handleRouteError(res, error, "Failed to process conversations request");
  }
}

/**
 * GET /api/conversations?user_ip=xxx
 * List all conversations for a user, ordered by most recent.
 */
async function handleGet(req: NextApiRequest, res: NextApiResponse) {
  const userIp = requireQueryString(req.query.user_ip, "user_ip", {
    maxLength: 128,
  });

  const { data, error } = await supabase
    .from("conversations")
    .select("id, user_ip, title, status, created_at, updated_at, messages")
    .eq("user_ip", userIp)
    .order("updated_at", { ascending: false });

  if (error) {
    console.error("Error fetching conversations:", error);
    return res.status(500).json({ error: "Failed to fetch conversations" });
  }

  // Return conversations with message count but truncated messages for sidebar
  const conversations = (data || []).map((conv: any) => ({
    ...conv,
    message_count: Array.isArray(conv.messages) ? conv.messages.length : 0,
    // Don't send full messages in list view — just last message preview
    last_message: Array.isArray(conv.messages) && conv.messages.length > 0
      ? conv.messages[conv.messages.length - 1]?.content?.substring(0, 100)
      : null,
    messages: undefined,
  }));

  return res.status(200).json({ conversations });
}

/**
 * POST /api/conversations
 * Create a new conversation.
 * Body: { user_ip: string }
 */
async function handlePost(req: NextApiRequest, res: NextApiResponse) {
  const body = requireBodyObject(req.body);
  const userIp = requireString(body.user_ip, "user_ip", { maxLength: 128 });

  const { data, error } = await supabase
    .from("conversations")
    .insert({
      user_ip: userIp,
      title: "New Chat",
      messages: [],
      status: "idle",
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating conversation:", error);
    return res.status(500).json({ error: "Failed to create conversation" });
  }

  return res.status(201).json({ conversation: data });
}
