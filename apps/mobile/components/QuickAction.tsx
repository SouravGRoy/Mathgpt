import React, { useEffect, useRef } from "react";
import { TouchableOpacity, View, Text, Animated } from "react-native";

interface QuickActionProps {
  title: string;
  description?: string;
  onPress: () => void;
}

export function QuickAction({ title, description, onPress }: QuickActionProps) {
  const scale = useRef(new Animated.Value(0.96)).current;

  useEffect(() => {
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 6 }).start();
  }, [scale]);

  return (
    <Animated.View style={{ transform: [{ scale }], flex: 1, marginRight: 12 }}>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.85}
        className="rounded-xl bg-surface-strong border border-border p-4"
      >
        <Text className="text-sm font-grotesk-medium text-text-primary">{title}</Text>
        {description ? (
          <Text className="text-xs text-text-secondary mt-1">{description}</Text>
        ) : null}
      </TouchableOpacity>
    </Animated.View>
  );
}

export default QuickAction;
