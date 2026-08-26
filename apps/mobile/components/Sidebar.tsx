import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Animated,
  Pressable,
  TextInput,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import type { Conversation } from "../lib/api";

const SIDEBAR_WIDTH = 280;

interface SidebarProps {
  conversations: Conversation[];
  currentConversationId: string | null;
  isOpen: boolean;
  slideAnim: Animated.Value;
  loading?: boolean;
  onClose: () => void;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string) => void;
}

export { SIDEBAR_WIDTH };

export function Sidebar({
  conversations,
  currentConversationId,
  isOpen,
  slideAnim,
  loading = false,
  onClose,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
}: SidebarProps) {
  const [search, setSearch] = useState("");

  const overlayOpacity = slideAnim.interpolate({
    inputRange: [-SIDEBAR_WIDTH, 0],
    outputRange: [0, 0.5],
    extrapolate: "clamp",
  });

  const normalizedQuery = search.trim().toLowerCase();

  const filteredConversations = useMemo(() => {
    if (!normalizedQuery) {
      return conversations;
    }

    return conversations.filter((conversation) => {
      const title = (conversation.title || "").toLowerCase();
      const preview = (conversation.last_message || "").toLowerCase();
      return title.includes(normalizedQuery) || preview.includes(normalizedQuery);
    });
  }, [conversations, normalizedQuery]);

  const renderConversation = ({ item }: { item: Conversation }) => {
    const isActive = item.id === currentConversationId;
    const isProcessing = item.status === "processing";

    return (
      <TouchableOpacity
        onPress={() => {
          onSelectConversation(item.id);
          onClose();
        }}
        activeOpacity={0.7}
        className={`mx-2 rounded-xl px-3 py-3 mb-0.5 ${
          isActive ? "bg-sidebar-active" : ""
        }`}
      >
        <View className="flex-row items-center justify-between">
          <View className="flex-1 mr-2">
            <Text
              className={`text-[14px] font-grotesk-medium ${
                isActive ? "text-text-primary" : "text-text-secondary"
              }`}
              numberOfLines={1}
            >
              {item.title || "New Chat"}
            </Text>
            {isProcessing && (
              <View className="flex-row items-center mt-1">
                <View className="w-1.5 h-1.5 rounded-full bg-accent mr-1.5" />
                <Text className="text-[11px] text-accent font-grotesk">
                  Processing...
                </Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation();
              onDeleteConversation(item.id);
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            className="active:opacity-100"
            style={{ opacity: isActive ? 0.8 : 0.35 }}
          >
            <Ionicons name="trash-outline" size={14} color="#ef4444" />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  if (!isOpen) return null;

  return (
    <View
      className="absolute top-0 left-0 bottom-0 right-0"
      style={{ zIndex: 100 }}
    >
      {/* Overlay */}
      <Pressable
        onPress={onClose}
        className="absolute top-0 left-0 bottom-0 right-0"
      >
        <Animated.View
          className="flex-1 bg-black"
          style={{ opacity: overlayOpacity }}
        />
      </Pressable>

      {/* Sidebar Panel */}
      <Animated.View
        className="absolute top-0 bottom-0 bg-sidebar"
        style={{
          width: SIDEBAR_WIDTH,
          transform: [{ translateX: slideAnim }],
        }}
      >
        {/* Header */}
        <View className="pt-16 pb-3 px-4 border-b border-border">
          <View className="flex-row items-center justify-between">
            <Text className="text-text-primary text-lg font-grotesk-semibold">
              Chats
            </Text>
            <View className="flex-row items-center gap-2">
              <TouchableOpacity
                onPress={() => {
                  onNewChat();
                  onClose();
                }}
                className="w-9 h-9 rounded-xl bg-sidebar-hover items-center justify-center"
                activeOpacity={0.7}
              >
                <Ionicons name="create-outline" size={18} color="#ececec" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={onClose}
                className="w-9 h-9 rounded-xl bg-sidebar-hover items-center justify-center"
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={18} color="#ececec" />
              </TouchableOpacity>
            </View>
          </View>

          <View className="mt-3 flex-row items-center bg-sidebar-hover border border-border rounded-xl px-3 h-10">
            <Ionicons name="search" size={15} color="#9a9a9a" />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search conversations"
              placeholderTextColor="#8894a7"
              className="flex-1 ml-2 text-text-primary text-[13px] font-grotesk"
            />
          </View>
        </View>

        {/* Conversation List */}
        <FlatList
          data={filteredConversations}
          renderItem={renderConversation}
          keyExtractor={(item) => item.id}
          className="flex-1 pt-2"
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            loading ? (
              <View className="px-3 pt-1 pb-2">
                {Array.from({ length: 6 }).map((_, index) => (
                  <View
                    key={index}
                    className="h-14 rounded-xl bg-sidebar-hover border border-border mb-2"
                  />
                ))}
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View className="items-center justify-center py-12 px-6">
              <Ionicons name="chatbubbles-outline" size={40} color="#6b6b6b" />
              <Text className="text-text-muted text-sm font-grotesk text-center mt-3">
                {normalizedQuery
                  ? "No matching conversations"
                  : "No conversations yet.\nStart a new chat!"}
              </Text>
            </View>
          }
        />

        {/* Footer */}
        <View className="pb-8 pt-3 px-4 border-t border-border">
          <Text className="text-text-muted text-[11px] font-grotesk text-center">
            Mathflow • Powered by AI
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}
