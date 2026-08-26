# Mathflow Chat App — Codex Context Prompt

## Final Goal

Build a **server-side-first, responsive chat application** (monorepo) that re-implements a ChatGPT-like experience. The project is a take-home assessment due in 7 days. It will be assessed on code quality, snappiness/speed, UI/UX, and ability to explain decisions.

### Core Requirements
1. **React Native Expo app** (`apps/mobile/`) — ChatGPT-style chat UI using NativeWind (Tailwind for RN)
   - Collapsible left sidebar showing conversation history
   - "New Chat" button
   - Main chat area with streamed assistant/user bubbles
2. **Next.js API backend** (`apps/api/`) — Pages Router, all 3rd-party calls behind `/api/` routes
   - Never call Supabase or OpenRouter from the client
3. **Supabase (cloud)** — Postgres database
   - `conversations` table (user_ip, OpenAI-style messages JSONB, status, title)
   - `transactions` table (audit log — every LLM call with input/output/tokens/status)
   - `push_tokens` table (device push tokens per user_ip)
4. **OpenRouter.ai** for LLM — using `meta-llama/llama-3.1-8b-instruct:free` (free model)
5. **Expo Push Notifications** — notify user when chat completes if app is backgrounded
6. **Conversation persistence by user_ip** — close app, come back later, response is saved
7. **Background completion** — start chat, create new one, go back to first — completed response is there

---

## What Has Been Built (Current State)

### Monorepo Structure
```
Mathflow/
├── apps/
│   ├── api/          # Next.js 16 (Pages Router) — TypeScript
│   │   ├── lib/
│   │   │   ├── supabase.ts      — Admin client + TS types (Conversation, Transaction, PushToken, Message)
│   │   │   ├── openrouter.ts    — Streaming chat completion + title generation
│   │   │   └── push.ts          — Expo push API, token validation, notifyUser helper
│   │   ├── pages/api/
│   │   │   ├── conversations/
│   │   │   │   ├── index.ts     — GET (list by user_ip) / POST (create)
│   │   │   │   └── [id].ts     — GET (single with messages) / DELETE
│   │   │   ├── chat.ts          — POST SSE streaming (message→supabase→openrouter→stream→save→push)
│   │   │   ├── push-token.ts    — POST (register) / DELETE (invalidate) with format validation
│   │   │   └── generate-title.ts — POST (AI-generate title from first message)
│   │   ├── next.config.js       — CORS headers, env forwarding
│   │   └── .env.local           — SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OPENROUTER_API_KEY
│   └── mobile/       # Expo SDK 54 — TypeScript, NativeWind v4
│       ├── app/
│       │   ├── _layout.tsx      — Root layout: Inter fonts, splash, notification listeners
│       │   └── index.tsx        — Main chat screen: header, messages, empty state, sidebar
│       ├── components/
│       │   ├── ChatComponents.tsx — MessageBubble (animated), TypingIndicator (pulsing dots), StreamingCursor
│       │   ├── ChatInput.tsx     — Multi-line input, animated send button, disabled-during-stream
│       │   └── Sidebar.tsx       — Animated slide-in panel, conversation list, new chat, delete
│       ├── lib/
│       │   ├── api.ts           — Full API client (CRUD + SSE stream parser)
│       │   ├── useChat.ts       — Chat state hook (optimistic updates, streaming, auto-create)
│       │   ├── useUserIp.ts     — Fetches public IP via ipify
│       │   └── notifications.ts — Push permission, token registration, Android channel
│       ├── tailwind.config.js   — Dark theme colors (ChatGPT-inspired), Inter fonts
│       ├── metro.config.js      — NativeWind integration
│       ├── babel.config.js      — NativeWind JSX source
│       └── global.css           — Tailwind directives
├── supabase/
│   └── migrations/001_init.sql  — Full schema (3 tables, indexes, auto-update triggers)
├── package.json                 — npm workspaces root
└── .env.example
```

### Build Status
- ✅ `apps/api/` — `next build` succeeds, all 5 API routes compile
- ✅ `apps/mobile/` — `tsc --noEmit` passes, 0 TypeScript errors
- ❌ Not yet tested end-to-end (needs real Supabase + OpenRouter keys)

### Key Design Decisions Already Made
- OpenAI message format `[{role, content}]` used end-to-end (DB JSONB → API → React Native state)
- SSE streaming with custom events: `token`, `done`, `title`, `error`
- Conversation `status` field: `idle → processing → completed/error` enables background completion
- User identification by public IP (fetched from ipify.org)
- Push token validation: regex check for `ExponentPushToken[…]` / `ExpoPushToken[…]`
- Auto-invalidation of stale push tokens on `DeviceNotRegistered` error
- Title auto-generated after first message via background LLM call

---

## What's Left To Do

### Must-Do (Required for assessment)
1. **Run the Supabase migration** — execute `001_init.sql` on the cloud Supabase instance
2. **Configure real API keys** in `apps/api/.env.local` (Supabase URL + service role key, OpenRouter key)
3. **End-to-end testing** — verify the full flow works:
   - Create conversation → send message → see streamed response → response saved in DB
   - Close app → reopen → conversations load from server with saved responses
   - Start chat → new chat → go back → completed response is visible
   - Push notification fires when chat completes and app is backgrounded
4. **Fix any runtime bugs** discovered during E2E testing (streaming edge cases, error handling, etc.)
5. **Physical device testing** for push notifications (won't work on simulator)
   - Update `API_BASE` in `apps/mobile/lib/api.ts` to machine's local network IP for device testing

### Should-Do (Polish for assessment)
6. **Markdown rendering** in assistant messages — install `react-native-markdown-display` and render formatted responses
7. **Swipe-to-delete** on sidebar conversations using `react-native-gesture-handler`
8. **Loading states** — skeleton loaders when fetching conversation history
9. **Error retry** — retry button on failed messages
10. **Haptic feedback** on send and sidebar interactions
11. **Conversation search** in sidebar
12. **Rate limiting/debounce** on send button
13. **Code syntax highlighting** in responses

### Nice-to-Have (Bonus points)
14. **Deploy API to Vercel** — production URL for demo
15. **Image support** in conversations (spec says "optional")
16. **GitHub repo** — private repo shared with `ygk2@cornell.edu`
17. **1-2 minute demo recording** of the application
18. **README.md** with setup instructions, architecture diagram, and design decisions

---

## Tech Stack Summary
| Layer | Technology | Version |
|-------|-----------|---------|
| Mobile | React Native + Expo | SDK 54, RN 0.81 |
| Styling | NativeWind (Tailwind for RN) | v4 + Tailwind CSS 3 |
| Backend | Next.js (Pages Router) | v16 |
| Database | Supabase (Postgres, cloud) | @supabase/supabase-js |
| LLM | OpenRouter → Llama 3.1 8B | Free tier model |
| Notifications | Expo Push + expo-notifications | SDK 54 compatible |
| Fonts | Inter (via @expo-google-fonts) | 400/500/600/700 |
