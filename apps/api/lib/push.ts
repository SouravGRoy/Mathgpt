import { env } from "./env";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

/**
 * Validate an Expo Push Token format.
 * Valid formats: ExponentPushToken[...] or ExpoPushToken[...]
 */
export function validatePushToken(token: string): boolean {
  return /^(ExponentPushToken|ExpoPushToken)\[.+\]$/.test(token);
}

interface PushPayload {
  to: string;
  title: string;
  body: string;
  sound?: "default" | null;
  data?: Record<string, unknown>;
}

interface PushTicket {
  id?: string;
  status: "ok" | "error";
  message?: string;
  details?: Record<string, unknown>;
}

/**
 * Send a push notification via Expo Push API.
 */
export async function sendPushNotification(
  expoPushToken: string,
  title: string,
  body: string,
  data?: Record<string, unknown>
): Promise<PushTicket | null> {
  if (!validatePushToken(expoPushToken)) {
    console.warn(`Invalid push token: ${expoPushToken}`);
    return null;
  }

  const payload: PushPayload = {
    to: expoPushToken,
    title,
    body,
    sound: "default",
    data,
  };

  try {
    const headers: Record<string, string> = {
      Accept: "application/json",
      "Accept-encoding": "gzip, deflate",
      "Content-Type": "application/json",
    };

    // Add access token if available (Enhanced Push Security)
    const accessToken = env.getExpoAccessToken();
    if (accessToken) {
      headers["Authorization"] = `Bearer ${accessToken}`;
    }

    const response = await fetch(EXPO_PUSH_URL, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    const result = await response.json();
    const ticket: PushTicket = result.data;

    if (ticket.status === "error") {
      console.error("Push notification error:", ticket.message, ticket.details);
    }

    return ticket;
  } catch (error) {
    console.error("Failed to send push notification:", error);
    return null;
  }
}

/**
 * Send push notifications to all valid tokens for a user_ip.
 */
export async function notifyUser(
  userIp: string,
  title: string,
  body: string,
  data?: Record<string, unknown>
): Promise<void> {
  // Import supabase here to avoid circular deps
  const { supabase } = await import("./supabase");

  const { data: tokens, error } = await supabase
    .from("push_tokens")
    .select("token")
    .eq("user_ip", userIp)
    .eq("is_valid", true);

  if (error || !tokens?.length) return;

  const promises = tokens.map((t) =>
    sendPushNotification(t.token, title, body, data)
  );

  const results = await Promise.allSettled(promises);

  // Invalidate tokens that got "DeviceNotRegistered" errors
  for (let i = 0; i < results.length; i++) {
    const result = results[i];
    if (result.status === "fulfilled" && result.value?.details?.error === "DeviceNotRegistered") {
      await supabase
        .from("push_tokens")
        .update({ is_valid: false })
        .eq("token", tokens[i].token);
    }
  }
}
