
import React, { useEffect, useRef } from "react";
import { View, Animated, StyleSheet } from "react-native";

export function CosmicOrb({ size = 220 }: { size?: number }) {
  const pulse = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 2000, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 2000, useNativeDriver: true }),
      ])
    ).start();

    Animated.loop(
      Animated.timing(rotate, { toValue: 1, duration: 20000, useNativeDriver: true })
    ).start();
  }, [pulse, rotate]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1.06] });
  const glowOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.12, 0.28] });
  const rotateDeg = rotate.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Animated.View
        style={[
          styles.outer,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            transform: [{ scale }, { rotate: rotateDeg }],
            opacity: glowOpacity,
          },
        ]}
      />

      <View style={[styles.middle, { width: size * 0.78, height: size * 0.78, borderRadius: (size * 0.78) / 2 }]} />

      <View style={[styles.sphere, { width: size * 0.56, height: size * 0.56, borderRadius: (size * 0.56) / 2 }]} />

      <View style={[styles.innerGlow, { width: size * 0.4, height: size * 0.4, borderRadius: (size * 0.4) / 2 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    position: "absolute",
    backgroundColor: "rgba(34,197,94,0.06)",
    shadowColor: "#06b6d4",
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.18,
    shadowRadius: 40,
    elevation: 8,
    borderWidth: 0,
  },
  middle: {
    position: "absolute",
    backgroundColor: "rgba(34,197,94,0.06)",
    opacity: 0.6,
    borderRadius: 9999,
  },
  sphere: {
    backgroundColor: "#0f1724",
    borderWidth: 1,
    borderColor: "rgba(148,163,184,0.06)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.6,
    shadowRadius: 18,
  },
  innerGlow: {
    position: "absolute",
    backgroundColor: "rgba(59,130,246,0.06)",
  },
});

export default CosmicOrb;
