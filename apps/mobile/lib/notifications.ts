import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import Constants from "expo-constants";
import { Platform } from "react-native";
import { registerPushToken } from "./api";

// Configure how notifications appear when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldFlashScreen: false,
    shouldShowList: true,
  }),
});

/**
 * Register for push notifications and return the ExpoPushToken.
 */
export async function registerForPushNotificationsAsync(): Promise<
  string | null
> {
  const isExpoGo =
    Constants.appOwnership === "expo" ||
    Constants.executionEnvironment === "storeClient";

  // Expo Go does not fully support expo-notifications, so skip setup there.
  if (isExpoGo) {
    console.log("Push notifications require a development build - skipping in Expo Go");
    return null;
  }

  // Push notifications only work on physical devices
  if (!Device.isDevice) {
    console.log("Push notifications require a physical device");
    return null;
  }

  // Check / request permissions
  const { status: existingStatus } =
    await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.log("Push notification permission not granted");
    return null;
  }

  // Android notification channel
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Default",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#10a37f",
    });
  }

  // Get the push token
  try {
    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId;

    // Skip push notifications if no valid projectId is configured
    if (!projectId || projectId === "mathflow-local-dev") {
      console.log("Push notifications not configured - skipping token registration");
      return null;
    }

    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId,
    });

    return tokenData.data;
  } catch (error) {
    console.warn("Failed to get push token (this is normal in development):", error);
    return null;
  }
}

/**
 * Register push token and send to backend.
 */
export async function setupPushNotifications(
  userIp: string
): Promise<string | null> {
  const token = await registerForPushNotificationsAsync();

  if (token && userIp) {
    try {
      await registerPushToken(userIp, token);
      console.log("Push token registered:", token);
    } catch (error) {
      console.error("Failed to register push token with server:", error);
    }
  }

  return token;
}
