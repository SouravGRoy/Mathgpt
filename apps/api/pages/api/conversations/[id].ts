import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "../../../lib/supabase";
import {
  handleRouteError,
  methodNotAllowed,
  requireBodyObject,
  requireQueryString,
  requireString,
  requireUuid,
} from "../../../lib/request";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  try {
    const id = requireUuid(
      requireQueryString(req.query.id, "id", { maxLength: 64 }),
      "id"
    );

    if (req.method === "GET") {
      const userIp = requireQueryString(req.query.user_ip, "user_ip", {
        maxLength: 128,
      });
      return await handleGet(id, userIp, res);
    }

    if (req.method === "DELETE") {
      let userIp: string | null = null;

      if (req.body && typeof req.body === "object") {
        const body = requireBodyObject(req.body);
        if (typeof body.user_ip === "string") {
          userIp = requireString(body.user_ip, "user_ip", { maxLength: 128 });
        }
      }

      if (!userIp) {
        userIp = requireQueryString(req.query.user_ip, "user_ip", {
          maxLength: 128,
        });
      }

      return await handleDelete(id, userIp, res);
    }

    return methodNotAllowed(res, ["GET", "DELETE", "OPTIONS"]);
  } catch (error) {
    return handleRouteError(
      res,
      error,
      "Failed to process conversation request"
    );
  }
}

/**
 * GET /api/conversations/:id
 * Get a single conversation with full messages.
 */
async function handleGet(id: string, userIp: string, res: NextApiResponse) {
  const { data, error } = await supabase
    .from("conversations")
    .select("*")
    .eq("id", id)
    .eq("user_ip", userIp)
    .single();

  if (error || !data) {
    return res.status(404).json({ error: "Conversation not found" });
  }

  return res.status(200).json({ conversation: data });
}

/**
 * DELETE /api/conversations/:id
 * Delete a conversation (cascades to transactions).
 */
async function handleDelete(
  id: string,
  userIp: string,
  res: NextApiResponse
) {
  const { data, error } = await supabase
    .from("conversations")
    .delete()
    .eq("id", id)
    .eq("user_ip", userIp)
    .select("id");

  if (error) {
    console.error("Error deleting conversation:", error);
    return res.status(500).json({ error: "Failed to delete conversation" });
  }

  if (!data || data.length === 0) {
    return res.status(404).json({ error: "Conversation not found" });
  }

  return res.status(200).json({ success: true });
}
