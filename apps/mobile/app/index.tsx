import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";

import { useUserIp } from "../lib/useUserIp";
import { useChat } from "../lib/useChat";
import { setupPushNotifications } from "../lib/notifications";
import {
  getConversations,
  deleteConversation,
  type Conversation,
} from "../lib/api";

import { MessageBubble } from "../components/ChatComponents";
import { ChatInput } from "../components/ChatInput";
import { Sidebar, SIDEBAR_WIDTH } from "../components/Sidebar";
import CosmicOrb from "../components/CosmicOrb";
import AnimatedStarfield from "../components/AnimatedStarfield";
import { QuickAction } from "../components/QuickAction";

export default function ChatScreen() {
  const router = useRouter();
  const { userIp, loading: ipLoading } = useUserIp();
  const {
    messages,
    isStreaming,
    error,
    sendMessage,
    stopStreaming,
    retryLastMessage,
    canRetry,
    clearError,
    loadConversation,
    startNewConversation,
    currentConversationId,
    conversationTitle,
  } = useChat(userIp);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isConversationsLoading, setIsConversationsLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showErrorDetails, setShowErrorDetails] = useState(false);
  const [copiedError, setCopiedError] = useState(false);

  const slideAnim = useRef(new Animated.Value(-SIDEBAR_WIDTH)).current;
  const flatListRef = useRef<FlatList>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fetch conversations on mount and when IP is ready
  const fetchConversations = useCallback(async (showLoader = false) => {
    if (!userIp) return;

    if (showLoader) {
      setIsConversationsLoading(true);
    }

    try {
      const convs = await getConversations(userIp);
      setConversations(convs);
    } catch (err) {
      console.error("Failed to fetch conversations:", err);
    } finally {
      if (showLoader) {
        setIsConversationsLoading(false);
      }
    }
  }, [userIp]);

  useEffect(() => {
    if (userIp) {
      fetchConversations(true);
      // Register push notifications
      setupPushNotifications(userIp);
    }
  }, [userIp, fetchConversations]);

  // Refresh conversations after streaming completes
  useEffect(() => {
    if (!isStreaming && currentConversationId) {
      fetchConversations();
    }
  }, [isStreaming, currentConversationId, fetchConversations]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  useEffect(() => {
    if (error) {
      setShowErrorDetails(false);
    }
    setCopiedError(false);
    if (copyTimeoutRef.current) {
      clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }
  }, [error?.timestamp]);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  // Sidebar animation
  const toggleSidebar = useCallback(
    (open: boolean) => {
      setSidebarOpen(open);
      Animated.spring(slideAnim, {
        toValue: open ? 0 : -SIDEBAR_WIDTH,
        useNativeDriver: true,
        damping: 25,
        stiffness: 200,
      }).start();
    },
    [slideAnim]
  );

  const handleNewChat = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    await startNewConversation();
    fetchConversations();
  }, [startNewConversation, fetchConversations]);

  const handleSelectConversation = useCallback(
    async (id: string) => {
      Haptics.selectionAsync().catch(() => {});
      await loadConversation(id);
    },
    [loadConversation]
  );

  const handleDeleteConversation = useCallback(
    async (id: string) => {
      if (!userIp) {
        return;
      }

      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
          () => {}
        );

        await deleteConversation(id, userIp);
        setConversations((prev) => prev.filter((c) => c.id !== id));
        if (id === currentConversationId) {
          await startNewConversation();
        }
      } catch (err) {
        console.error("Failed to delete conversation:", err);
      }
    },
    [currentConversationId, startNewConversation, userIp]
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchConversations();
    if (currentConversationId) {
      await loadConversation(currentConversationId);
    }
    setRefreshing(false);
  }, [fetchConversations, currentConversationId, loadConversation]);

  const handleStopStreaming = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    stopStreaming();
  }, [stopStreaming]);

  const handleCopyError = useCallback(async () => {
    if (!error) {
      return;
    }

    const lines = [
      `Title: ${error.title}`,
      `Message: ${error.message}`,
      error.code ? `Code: ${error.code}` : null,
      error.detail ? `Detail: ${error.detail}` : null,
      `Time: ${new Date(error.timestamp).toISOString()}`,
    ].filter(Boolean) as string[];

    await Clipboard.setStringAsync(lines.join("\n"));
    Haptics.selectionAsync().catch(() => {});
    setCopiedError(true);

    if (copyTimeoutRef.current) {
      clearTimeout(copyTimeoutRef.current);
    }
    copyTimeoutRef.current = setTimeout(() => {
      setCopiedError(false);
    }, 1500);
  }, [error]);

  const visibleMessages = useMemo(
    () => messages.filter((m) => m.role !== "system"),
    [messages]
  );

  // Loading state
  if (ipLoading) {
    return (
      <SafeAreaView className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#2dd4bf" />
        <Text className="text-text-secondary mt-4 font-grotesk">
          Initializing...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={["top"]}>
      <AnimatedStarfield />
      <View pointerEvents="none" style={styles.glowTop} />
      <View pointerEvents="none" style={styles.glowBottom} />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        {/* Header */}
        <View className="flex-row items-center justify-between px-4 py-3 border-b border-border">
          <TouchableOpacity
            onPress={() => toggleSidebar(true)}
            className="w-10 h-10 rounded-xl items-center justify-center"
            activeOpacity={0.7}
          >
            <Ionicons name="menu" size={22} color="#f4f7fb" />
          </TouchableOpacity>

          <View className="flex-1 items-center mx-4">
            <Text
              className="text-text-primary text-[15px] font-grotesk-semibold"
              numberOfLines={1}
            >
              {conversationTitle}
            </Text>
            {isStreaming && (
              <View className="flex-row items-center mt-0.5">
                <View className="w-1.5 h-1.5 rounded-full bg-accent mr-1.5" />
                <Text className="text-accent text-[11px] font-grotesk">
                  Generating...
                </Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            onPress={handleNewChat}
            className="w-10 h-10 rounded-xl items-center justify-center"
            activeOpacity={0.7}
          >
            <Ionicons name="create-outline" size={22} color="#f4f7fb" />
          </TouchableOpacity>
        </View>

        <View className="px-4 pt-3 pb-1 flex-row gap-2">
          <TouchableOpacity
            onPress={() => router.push("/rooms")}
            className="flex-1 rounded-2xl border border-border bg-surface-strong px-4 py-3 overflow-hidden"
            activeOpacity={0.8}
          >
            <View className="flex-row items-start justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-text-primary font-grotesk-semibold text-[13px]">
                  Community rooms
                </Text>
                <Text className="text-text-secondary font-grotesk text-[11px] mt-0.5">
                  Join study groups and live help
                </Text>
              </View>
              <View className="w-8 h-8 rounded-xl bg-white/5 items-center justify-center flex-shrink-0 mt-0.5">
                <Ionicons name="people-outline" size={18} color="#8B7FF0" />
              </View>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => router.push("/challenge")}
            className="flex-1 rounded-2xl border border-border bg-surface-strong px-4 py-3 overflow-hidden"
            activeOpacity={0.8}
          >
            <View className="flex-row items-start justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-text-primary font-grotesk-semibold text-[13px]">
                  Daily challenge
                </Text>
                <Text className="text-text-secondary font-grotesk text-[11px] mt-0.5">
                  50 XP for the right answer
                </Text>
              </View>
              <View className="w-8 h-8 rounded-xl bg-white/5 items-center justify-center flex-shrink-0 mt-0.5">
                <Ionicons name="flame-outline" size={18} color="#EF9F27" />
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* Chat Messages */}
        {messages.length === 0 ? (
          <View className="flex-1 px-6 pt-8 items-center">
            <View className="items-center">
              <CosmicOrb size={220} />
            </View>

            <View className="items-center mt-6">
              <Text className="text-3xl font-grotesk-semibold text-text-primary">Hey! 👋</Text>
              <Text className="text-lg text-text-secondary mt-2">What math problem can I help with?</Text>
            </View>

            <View className="w-full max-w-2xl grid grid-cols-1 md:grid-cols-3 gap-3 mt-8">
              <View style={{ flexDirection: 'row', gap: 12, width: '100%' }}>
                <QuickAction title="Solve Equation" description="Help with algebra and equations" onPress={() => sendMessage('Solve Equation')} />
                <QuickAction title="Calculus" description="Derivatives and integrals" onPress={() => sendMessage('Calculus')} />
                <QuickAction title="Word Problems" description="Step-by-step solutions" onPress={() => sendMessage('Word Problems')} />
              </View>
            </View>

            {/* single persistent input is handled at the bottom via ChatInput; removed duplicate inline input */}
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={visibleMessages}
            renderItem={({ item, index }) => (
              <MessageBubble
                message={item}
                isStreaming={isStreaming}
                isLast={index === visibleMessages.length - 1}
              />
            )}
            keyExtractor={(_, index) => index.toString()}
            className="flex-1"
            contentContainerStyle={{ paddingVertical: 8 }}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor="#2dd4bf"
              />
            }
          />
        )}

        {/* Error Banner */}
        {error && (
          <View className="mx-4 mb-2 px-4 py-3 bg-danger/10 border border-danger/30 rounded-2xl">
            <View className="flex-row items-start justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-danger text-[13px] font-grotesk-semibold">
                  {error.title}
                </Text>
                <Text className="text-text-secondary text-[12px] font-grotesk mt-1">
                  {error.message}
                </Text>
                {showErrorDetails && (
                  <View className="mt-2">
                    {error.code ? (
                      <Text className="text-text-muted text-[11px] font-grotesk">
                        Code: {error.code}
                      </Text>
                    ) : null}
                    <Text
                      className="text-text-muted text-[11px] font-grotesk mt-1"
                      numberOfLines={4}
                    >
                      {error.detail || "No additional details."}
                    </Text>
                  </View>
                )}
              </View>
              <TouchableOpacity
                onPress={clearError}
                className="w-8 h-8 rounded-full items-center justify-center bg-danger/20"
                activeOpacity={0.8}
              >
                <Ionicons name="close" size={16} color="#f87171" />
              </TouchableOpacity>
            </View>
            <View className="flex-row items-center mt-3">
              {canRetry ? (
                <TouchableOpacity
                  onPress={retryLastMessage}
                  className="px-3 py-1.5 rounded-lg bg-danger/30 mr-2"
                  activeOpacity={0.8}
                >
                  <Text className="text-danger text-[12px] font-grotesk-semibold">
                    Retry
                  </Text>
                </TouchableOpacity>
              ) : null}
              {error.detail ? (
                <TouchableOpacity
                  onPress={() => setShowErrorDetails((prev) => !prev)}
                  className="px-3 py-1.5 rounded-lg bg-surface-strong border border-border"
                  activeOpacity={0.8}
                >
                  <Text className="text-text-secondary text-[12px] font-grotesk-semibold">
                    {showErrorDetails ? "Hide details" : "Details"}
                  </Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                onPress={handleCopyError}
                className="px-3 py-1.5 rounded-lg bg-surface-strong border border-border flex-row items-center ml-2"
                activeOpacity={0.8}
              >
                <Ionicons
                  name={copiedError ? "checkmark" : "copy-outline"}
                  size={14}
                  color={copiedError ? "#2dd4bf" : "#c0cad6"}
                />
                <Text className="text-text-secondary text-[12px] font-grotesk-semibold ml-1.5">
                  {copiedError ? "Copied" : "Copy"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {isStreaming && (
          <View className="mx-4 mb-2 px-4 py-2 rounded-2xl bg-surface-strong border border-border flex-row items-center justify-between">
            <View className="flex-row items-center">
              <Ionicons name="sparkles" size={14} color="#2dd4bf" />
              <Text className="text-text-secondary text-[12px] font-grotesk ml-2">
                Streaming response...
              </Text>
            </View>
            <TouchableOpacity
              onPress={handleStopStreaming}
              className="flex-row items-center px-3 py-1.5 rounded-lg bg-danger/20 border border-danger/40"
              activeOpacity={0.8}
            >
              <Ionicons name="stop-circle" size={14} color="#f87171" />
              <Text className="text-danger text-[12px] font-grotesk-semibold ml-1.5">
                Stop
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Chat Input */}
        <ChatInput onSend={sendMessage} disabled={isStreaming} />
      </KeyboardAvoidingView>

      {/* Sidebar Overlay */}
      <Sidebar
        conversations={conversations}
        currentConversationId={currentConversationId}
        isOpen={sidebarOpen}
        slideAnim={slideAnim}
        onClose={() => toggleSidebar(false)}
        onSelectConversation={handleSelectConversation}
        onNewChat={handleNewChat}
        onDeleteConversation={handleDeleteConversation}
        loading={isConversationsLoading}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  glowTop: {
    position: "absolute",
    top: -140,
    right: -80,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: "rgba(45, 212, 191, 0.18)",
  },
  glowBottom: {
    position: "absolute",
    bottom: -140,
    left: -90,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "rgba(56, 189, 248, 0.12)",
  },
});
