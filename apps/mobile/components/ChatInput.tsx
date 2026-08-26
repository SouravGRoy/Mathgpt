import React, { useState, useRef } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  Animated,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled?: boolean;
}

export function ChatInput({ onSend, disabled = false }: ChatInputProps) {
  const [text, setText] = useState("");
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const inputRef = useRef<TextInput>(null);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;

    // Animate button press
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.85,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 80,
        useNativeDriver: true,
      }),
    ]).start();

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

    onSend(trimmed);
    setText("");
  };

  const hasText = text.trim().length > 0;

  return (
    <View className="px-6 py-4 bg-slate-900/50 border-t border-border">
      <View className="flex-row items-center bg-slate-800 rounded-xl border border-slate-700/50 px-3 py-2">
        <TextInput
          ref={inputRef}
          className="flex-1 text-white text-[15px] font-grotesk max-h-[120px] py-2 px-3"
          placeholder="Ask me anything..."
          placeholderTextColor="#8894a7"
          value={text}
          onChangeText={setText}
          multiline
          editable={!disabled}
          onSubmitEditing={handleSend}
          blurOnSubmit={false}
          returnKeyType="default"
        />
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <TouchableOpacity
            onPress={handleSend}
            disabled={!hasText || disabled}
            activeOpacity={0.7}
            className={`w-9 h-9 rounded-full items-center justify-center ml-2 mb-0.5 ${
              hasText && !disabled ? "bg-accent" : "bg-border"
            }`}
          >
            <Ionicons
              name="arrow-up"
              size={20}
              color={hasText && !disabled ? "#fff" : "#6b6b6b"}
            />
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
}
