# Mathflow Mobile

Expo React Native client for Mathflow.

## Features

- ChatGPT-like chat layout with animated sidebar history.
- Real-time token streaming from backend SSE.
- Markdown rendering for assistant responses.
- Retry support for failed sends.
- Haptic feedback for key interactions.
- Push token registration for completion notifications.

## API Base URL

Set one of these:

1. `EXPO_PUBLIC_API_BASE_URL`
2. `expo.extra.apiBaseUrl` in `app.json`

For a physical device on the same network, use your machine LAN IP (example: `http://192.168.1.12:3000`).

## Development

```bash
npm install
npm run start
```

Platform launch shortcuts:

- `npm run ios`
- `npm run android`
- `npm run web`

## Key Modules

- `app/index.tsx`: main chat screen orchestration.
- `lib/api.ts`: typed API client and SSE parser.
- `lib/http.ts`: shared request helper with timeout/error handling.
- `lib/useChat.ts`: chat lifecycle, optimistic state, retries.
- `components/ChatComponents.tsx`: chat bubble + markdown rendering.
- `components/Sidebar.tsx`: conversation history, search, and delete.
