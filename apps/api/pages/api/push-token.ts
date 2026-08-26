import type { NextApiRequest, NextApiResponse } from "next";
import { supabase } from "../../lib/supabase";
import { validatePushToken } from "../../lib/push";
import {
  handleRouteError,
  methodNotAllowed,
  requireBodyObject,
  requireString,
} from "../../lib/request";

/**
 * POST /api/push-token
 * Register or update a push token for a user_ip.
 * Body: { user_ip: string, token: string }
 *
 * DELETE /api/push-token
 * Invalidate a push token.
 * Body: { token: string }
 */
export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  try {
    if (req.method === "POST") {
      return await handlePost(req, res);
    }

    if (req.method === "DELETE") {
      return await handleDelete(req, res);
    }

    return methodNotAllowed(res, ["POST", "DELETE", "OPTIONS"]);
  } catch (error) {
    return handleRouteError(res, error, "Failed to process push token request");
  }
}

async function handlePost(req: NextApiRequest, res: NextApiResponse) {
  const body = requireBodyObject(req.body);
  const userIp = requireString(body.user_ip, "user_ip", { maxLength: 128 });
  const token = requireString(body.token, "token", { maxLength: 512 });

  // Validate token format
  if (!validatePushToken(token)) {
    return res.status(400).json({
      error: "Invalid push token format. Must be ExponentPushToken[...] or ExpoPushToken[...]",
    });
  }

  // Upsert: if token exists, update user_ip and re-validate; otherwise insert
  const { data, error } = await supabase
    .from("push_tokens")
    .upsert(
      {
        user_ip: userIp,
        token,
        is_valid: true,
      },
      { onConflict: "token" }
    )
    .select()
    .single();

  if (error) {
    console.error("Error registering push token:", error);
    return res.status(500).json({ error: "Failed to register push token" });
  }

  return res.status(200).json({ push_token: data });
}

async function handleDelete(req: NextApiRequest, res: NextApiResponse) {
  const body = requireBodyObject(req.body);
  const token = requireString(body.token, "token", { maxLength: 512 });

  const { error } = await supabase
    .from("push_tokens")
    .update({ is_valid: false })
    .eq("token", token);

  if (error) {
    console.error("Error invalidating push token:", error);
    return res.status(500).json({ error: "Failed to invalidate push token" });
  }

  return res.status(200).json({ success: true });
}
