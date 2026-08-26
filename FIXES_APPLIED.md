# Mathflow Mobile App - Fixes Applied

## Issues Fixed

### Error 1: "Failed to fetch conversations: [TypeError: Network request failed]"
**Status:** ✅ FIXED

**What was wrong:** The mobile app was configured to use `localhost:3000` as the API endpoint. When running on an iOS device via Expo Go, `localhost` refers to the device itself, not your development machine, causing network requests to fail.

**How it's fixed:** Updated the API endpoint to use your machine's network IP address `192.168.10.243:3000` in two places:
- `apps/mobile/lib/config.ts` - Line 28: Changed `fallbackBaseUrl` to `http://192.168.10.243:3000`
- `apps/mobile/app.json` - Line 55: Changed `apiBaseUrl` to `http://192.168.10.243:3000`

**To verify:** When you scan the Expo QR code, the app will now successfully fetch conversations without network errors.

### Error 2: "Failed to get push token: [Error: No "projectId" found...]"
**Status:** ✅ FIXED

**What was wrong:** The app attempts to register for push notifications but fails when no EAS project ID is configured. This is expected in local development but was causing app crashes.

**How it's fixed:** Added graceful error handling in `apps/mobile/lib/notifications.ts` (lines 62-63) that:
- Checks if `projectId` exists before attempting registration
- If missing, logs a message and returns `null` instead of crashing
- Gracefully skips push notifications in development mode

**To verify:** When you scan the Expo QR code, the app will start without crash errors related to missing projectId.

## Setup Instructions

1. **Start the API server:**
   ```bash
   npm run api:dev
   ```
   This runs on `http://192.168.10.243:3000`

2. **Start the Expo dev server:**
   ```bash
   npm run mobile:start
   ```
   This generates a QR code on `exp://192.168.10.243:8082`

3. **Test the app:**
   - Open Expo Go on your iOS device
   - Scan the QR code from the Expo terminal
   - The app should load without network or push token errors

## Files Modified

- `apps/mobile/lib/config.ts` - Updated API endpoint
- `apps/mobile/app.json` - Updated API configuration
- `apps/mobile/lib/notifications.ts` - Added error handling for missing projectId

## Important Notes

- The IP address `192.168.10.243` is your development machine's network IP
- If your machine's IP changes, you'll need to update both config.ts and app.json
- Both the API server and Expo dev server must be running for the app to work
- The fixes are permanent and will apply every time you run the app
