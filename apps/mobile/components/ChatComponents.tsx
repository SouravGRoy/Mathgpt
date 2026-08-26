import React, { useEffect, useRef } from "react";
import { View, Text, Animated } from "react-native";
import Markdown from "react-native-markdown-display";
import type { Message } from "../lib/api";

const markdownStyles = {
  body: {
    color: "#f4f7fb",
    fontFamily: "SpaceGrotesk_400Regular",
    fontSize: 15,
    lineHeight: 24,
    marginTop: 0,
    marginBottom: 0,
  },
  paragraph: {
    marginTop: 0,
    marginBottom: 8,
  },
  heading1: {
    color: "#f4f7fb",
    fontFamily: "SpaceGrotesk_700Bold",
    marginTop: 4,
    marginBottom: 8,
  },
  heading2: {
    color: "#f4f7fb",
    fontFamily: "SpaceGrotesk_600SemiBold",
    marginTop: 4,
    marginBottom: 8,
  },
  code_inline: {
    backgroundColor: "#0f131b",
    color: "#f4f7fb",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontFamily: "SpaceGrotesk_500Medium",
  },
  code_block: {
    backgroundColor: "#0f131b",
    color: "#f4f7fb",
    borderRadius: 10,
    padding: 10,
    fontFamily: "SpaceGrotesk_500Medium",
  },
  fence: {
    backgroundColor: "#0f131b",
    color: "#f4f7fb",
    borderRadius: 10,
    padding: 10,
    fontFamily: "SpaceGrotesk_500Medium",
  },
  blockquote: {
    borderLeftColor: "#2dd4bf",
    borderLeftWidth: 3,
    paddingLeft: 10,
    marginVertical: 8,
  },
  link: {
    color: "#2dd4bf",
  },
  list_item: {
    marginBottom: 4,
  },
};

interface MessageBubbleProps {
  message: Message;
  isStreaming?: boolean;
  isLast?: boolean;
}

export function MessageBubble({
  message,
  isStreaming = false,
  isLast = false,
}: MessageBubbleProps) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(8)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const isUser = message.role === "user";
  const isAssistant = message.role === "assistant";
  const isEmpty = !message.content && isAssistant;

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
      }}
      className={`flex-row px-4 py-3 ${isUser ? "justify-end" : "justify-start"}`}
    >
      {/* Avatar for assistant */}
      {isAssistant && (
        <View className="w-8 h-8 rounded-full bg-accent items-center justify-center mr-3 mt-1">
          <Text className="text-white text-xs font-grotesk-bold">M</Text>
        </View>
      )}

      {/* Message bubble */}
      <View
        className={`max-w-[80%] rounded-2xl px-4 py-3 border ${
          isUser
            ? "bg-accent border-accent-ink rounded-br-md"
            : "bg-surface border-border rounded-bl-md"
        }`}
      >
        {isEmpty ? (
          <TypingIndicator />
        ) : isUser ? (
          <Text
            className="text-[15px] leading-6 font-grotesk text-white"
            selectable
          >
            {message.content}
          </Text>
        ) : (
          <Markdown style={markdownStyles}>
            {message.content}
          </Markdown>
        )}

        {/* Streaming cursor */}
        {isStreaming && isLast && isAssistant && message.content ? (
          <StreamingCursor />
        ) : null}
      </View>

      {/* Avatar for user */}
      {isUser && (
        <View className="w-8 h-8 rounded-full bg-user-bubble items-center justify-center ml-3 mt-1">
          <Text className="text-text-primary text-xs font-grotesk-bold">U</Text>
        </View>
      )}
    </Animated.View>
  );
}

function TypingIndicator() {
  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animate = (dot: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(dot, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0.3,
            duration: 400,
            useNativeDriver: true,
          }),
        ])
      );

    animate(dot1, 0).start();
    animate(dot2, 150).start();
    animate(dot3, 300).start();
  }, [dot1, dot2, dot3]);

  return (
    <View className="flex-row items-center gap-1.5 py-1">
      {[dot1, dot2, dot3].map((dot, i) => (
        <Animated.View
          key={i}
          style={{ opacity: dot }}
          className="w-2 h-2 rounded-full bg-text-secondary"
        />
      ))}
    </View>
  );
}

function StreamingCursor() {
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [opacity]);

  return (
    <Animated.Text
      style={{ opacity }}
      className="text-accent text-[15px] font-grotesk-bold ml-0.5"
    >
      ▊
    </Animated.Text>
  );
}
