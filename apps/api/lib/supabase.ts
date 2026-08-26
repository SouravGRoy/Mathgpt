import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || '';
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!url || !key) {
  // In production, these must be present. During local dev, some routes may be stubbed.
}

export const supabaseAdmin = createClient(url, key, {
  auth: { persistSession: false }
});

export type SupabaseRow = Record<string, unknown>;
import { createClient } from "@supabase/supabase-js";
import { env } from "./env";

const supabaseUrl = env.getSupabaseUrl();
const supabaseServiceKey = env.getSupabaseServiceRoleKey();

// Server-side admin client — never expose to client
export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

// ─── Types ───────────────────────────────────────────────────────────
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
}

export interface Transaction {
  id: string;
  user_ip: string;
  conversation_id: string;
  input: string;
  output: string | null;
  model: string | null;
  input_tokens: number | null;
  output_tokens: number | null;
  status: "pending" | "streaming" | "completed" | "error";
  error: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface PushToken {
  id: string;
  user_ip: string;
  token: string;
  is_valid: boolean;
  created_at: string;
  updated_at: string;
}
