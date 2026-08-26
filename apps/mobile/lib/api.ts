import { requestJson, toApiUrl } from "./http";

export interface Message {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface Conversation {
  id: string;
  user_ip: string;
  title: string;
  messages: Message[];
  status: "idle" | "processing" | "completed" | "error";
  created_at: string;
  updated_at: string;
  message_count?: number;
  last_message?: string | null;
}

export interface Room {
  id: string;
  name: string;
  exam_track: string | null;
  member_count: number;
  created_at: string;
}

export interface RoomPost {
  id: string;
  room_id: string;
  user_id: string | null;
  problem_latex: string | null;
  solution_latex: string | null;
  explanation: string | null;
  upvotes: number;
  moderation_status: "pending" | "approved" | "rejected";
  created_at: string;
}

export interface DailyChallenge {
  id: string;
  date: string;
  question: string;
  answer: string;
  completions: number;
}

interface ConversationsResponse {
  conversations: Conversation[];
}

interface ConversationResponse {
  conversation: Conversation;
}

// ─── Conversations ───────────────────────────────────────────────────

export async function getConversations(
  userIp: string
): Promise<Conversation[]> {
  const data = await requestJson<ConversationsResponse>(
    `/api/conversations?user_ip=${encodeURIComponent(userIp)}`,
    { method: "GET" }
  );
  return data.conversations;
}

export async function getConversation(
  id: string,
  userIp: string
): Promise<Conversation> {
  const data = await requestJson<ConversationResponse>(
    `/api/conversations/${id}?user_ip=${encodeURIComponent(userIp)}`,
    { method: "GET" }
  );
  return data.conversation;
}

export async function createConversation(
  userIp: string
): Promise<Conversation> {
  const data = await requestJson<ConversationResponse>(`/api/conversations`, {
    method: "POST",
    body: JSON.stringify({ user_ip: userIp }),
  });
  return data.conversation;
}

export async function deleteConversation(id: string, userIp: string): Promise<void> {
  await requestJson<{ success: boolean }>(`/api/conversations/${id}`, {
    method: "DELETE",
    body: JSON.stringify({ user_ip: userIp }),
  });
}

// ─── Chat Streaming ─────────────────────────────────────────────────

export interface StreamCallbacks {
  onToken: (token: string) => void;
  onDone: (fullText: string) => void;
  onTitle?: (title: string) => void;
  onError: (error: StreamError) => void;
}

export interface StreamError {
  title: string;
  message: string;
  detail?: string;
  code?: string;
  retryable?: boolean;
}

export async function streamChat(
  conversationId: string,
  message: string,
  userIp: string,
  callbacks: StreamCallbacks
): Promise<() => void> {
  const controller = new AbortController();

  try {
    const res = await fetch(toApiUrl("/api/chat"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversation_id: conversationId,
        message,
        user_ip: userIp,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errorText = await res.text();
      let parsedMessage = "";
      try {
        const parsed = JSON.parse(errorText);
        if (parsed && typeof parsed.error === "string") {
          parsedMessage = parsed.error;
        }
      } catch {
        // Ignore JSON parse failures
      }

      const message = parsedMessage || "The server returned an error.";
      const retryable = res.status >= 500 || res.status === 429;
      const title = res.status >= 500 ? "Server error" : "Request rejected";

      callbacks.onError({
        title,
        message,
        detail: errorText || undefined,
        code: `HTTP ${res.status}`,
        retryable,
      });
      return () => controller.abort();
    }

    const decoder = new TextDecoder();
    let buffer = "";
    let streamedText = "";
    let doneReceived = false;

    const handleEventObject = (event: any) => {
      switch (event.type) {
        case "token":
          if (typeof event.content === "string") {
            streamedText += event.content;
            callbacks.onToken(event.content);
          }
          break;
        case "done":
          doneReceived = true;
          callbacks.onDone(
            typeof event.content === "string" && event.content.length
              ? event.content
              : streamedText
          );
          break;
        case "title":
          if (typeof event.content === "string") {
            callbacks.onTitle?.(event.content);
          }
          break;
        case "error":
          callbacks.onError(
            typeof event.content === "string" ? event.content : "Stream error"
          );
          break;
      }
    };

    const reader = res.body?.getReader();
    if (!reader) {
      // Fallback for environments that don't expose ReadableStream (React Native / Expo)
      try {
        const text = await res.text();
        const lines = text.split("\n");
        for (const raw of lines) {
          const trimmed = raw.trim();
          if (!trimmed || !trimmed.startsWith("data: ")) continue;
          const jsonStr = trimmed.slice(6);
          if (jsonStr === "[DONE]") {
            callbacks.onDone(streamedText);
            return () => controller.abort();
          }
          try {
            const event = JSON.parse(jsonStr);
            handleEventObject(event);
          } catch {
            // skip
          }
        }

        if (!doneReceived && streamedText) {
          callbacks.onDone(streamedText);
        }
        return () => controller.abort();
      } catch (err: any) {
        callbacks.onError({
          title: "No response body",
          message: "The server sent an empty response.",
          detail: err?.message,
          retryable: true,
        });
        return () => controller.abort();
      }
    }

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
            if (!trimmed || !trimmed.startsWith("data: ")) continue;

            const jsonStr = trimmed.slice(6);
            if (jsonStr === "[DONE]") {
              callbacks.onDone(streamedText);
              return;
            }

            try {
              const event = JSON.parse(jsonStr);
              handleEventObject(event);
            } catch {
              // Skip malformed chunks
            }
          }
        }

        if (!doneReceived && streamedText) {
          callbacks.onDone(streamedText);
        }
      } catch (err: any) {
        if (err.name !== "AbortError") {
          callbacks.onError({
            title: "Stream error",
            message: "The response stream was interrupted.",
            detail: err.message,
            retryable: true,
          });
        }
      }
    };

    void processStream();
  } catch (err: any) {
    if (err.name !== "AbortError") {
      callbacks.onError({
        title: "Network error",
        message: "Unable to reach the server.",
        detail: err.message,
        retryable: true,
      });
    }
  }

  return () => controller.abort();
}

// ─── Push Token ──────────────────────────────────────────────────────

export async function registerPushToken(
  userIp: string,
  token: string
): Promise<void> {
  await requestJson<{ push_token: unknown }>("/api/push-token", {
    method: "POST",
    body: JSON.stringify({ user_ip: userIp, token }),
  });
}

// ─── Community ──────────────────────────────────────────────────────

interface RoomsResponse {
  data: {
    rooms: Room[];
  };
  error: string | null;
}

interface RoomPostsResponse {
  data: {
    room: Room;
    posts: RoomPost[];
  };
  error: string | null;
}

interface ChallengeResponse {
  data: {
    challenge: DailyChallenge;
  };
  error: string | null;
}

interface ChallengeSubmitResponse {
  data: {
    correct: boolean;
    challenge: DailyChallenge;
    xpAwarded: number;
  };
  error: string | null;
}

export async function getRooms(examTrack?: string): Promise<Room[]> {
  const suffix = examTrack ? `?examTrack=${encodeURIComponent(examTrack)}` : "";
  const res = await requestJson<RoomsResponse>(`/api/rooms${suffix}`, { method: "GET" });
  return res.data.rooms;
}

export async function getRoomPosts(roomId: string): Promise<RoomPostsResponse["data"]> {
  const res = await requestJson<RoomPostsResponse>(`/api/rooms/${roomId}/posts`, { method: "GET" });
  return res.data;
}

export async function createRoomPost(
  roomId: string,
  payload: { explanation: string; problemLatex?: string | null; solutionLatex?: string | null }
): Promise<RoomPost> {
  const res = await requestJson<{ data: { post: RoomPost }; error: string | null }>(
    `/api/rooms/${roomId}/posts`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
  return res.data.post;
}

export async function upvoteRoomPost(roomId: string, postId: string): Promise<RoomPost> {
  const res = await requestJson<{ data: { post: RoomPost }; error: string | null }>(
    `/api/rooms/${roomId}/posts`,
    {
      method: "POST",
      body: JSON.stringify({ upvotePostId: postId }),
    }
  );
  return res.data.post;
}

export async function getTodaysChallenge(): Promise<DailyChallenge> {
  const res = await requestJson<ChallengeResponse>(`/api/challenge`, { method: "GET" });
  return res.data.challenge;
}

export async function submitChallengeAnswer(answer: string): Promise<ChallengeSubmitResponse["data"]> {
  const res = await requestJson<ChallengeSubmitResponse>(`/api/challenge`, {
    method: "POST",
    body: JSON.stringify({ answer }),
  });
  return res.data;
}
